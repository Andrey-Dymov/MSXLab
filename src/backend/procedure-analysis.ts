import {visibleLabels} from './visibleLabels';
import {findProcedureEnd} from './procedure-end';
import {researchIndex,researchListing} from './research';
import {assemblyContext} from './assembly-context';
import {labelDocumented} from './labelText';
import {uniqueProposals} from './ai-proposals';
import type {Label,Snapshot,AiSuggestion,MemoryScope} from './types';
export class AnalysisResultError extends Error {
 readonly recoverable=true;
 get diagnostics(){return this.details;}
 constructor(public code:string,message:string,public details:Record<string,unknown>={}){super(message);this.name='AnalysisResultError';}
}
function normalizedName(name:unknown){
 if(typeof name!=='string')return undefined;
 const value=name.trim().toUpperCase();
 return /^[A-Z_][A-Z0-9_]{0,63}$/.test(value)?value:undefined;
}
function availableName(name:string,address:number,occupied:Set<string>){
 if(!occupied.has(name)){occupied.add(name);return name;}
 const addressSuffix='_'+address.toString(16).toUpperCase().padStart(4,'0');
 for(let n=1;;n++){
  const suffix=addressSuffix+(n===1?'':'_'+n);
  const candidate=name.slice(0,64-suffix.length)+suffix;
  if(!occupied.has(candidate)){occupied.add(candidate);return candidate;}
 }
}
export function procedureAnalysisInput(address:number,labels:Label[],snapshot:Snapshot){
 const active=visibleLabels(labels,snapshot).filter(l=>l.space==='cpu');
 const range=findProcedureEnd(snapshot.cpu,address,active);
 if(!range)throw Error('Не удалось определить конец процедуры по RET или конечному переходу.');
 const rows=researchListing(snapshot.cpu,address,researchIndex(active),4096,range.end);
 if(!rows.length||rows.some(r=>r.kind!=='code')||rows.at(-1)!.address+rows.at(-1)!.size-1!==range.end)throw Error('В диапазоне процедуры обнаружены данные или неизвестные команды.');
 const column=snapshot.memorySlots?.columns.find(c=>c.activePages.includes(address>>>14));
 const memoryScope:MemoryScope|undefined=column?{primary:column.primary,secondary:column.secondary,...(column.bankCount?{bank:column.banks?.[address>>>14]}:{})}:undefined;
 const rootLabel=active.find(l=>l.address===address&&l.type!=='COMMENT');
 return {rootLabel:rootLabel?JSON.stringify(rootLabel):undefined,address,end:range.end,rows,memoryScope,context:assemblyContext(rows,labels,snapshot)+'\n\nАвтоматическое распознавание безымянной процедуры. Предложи именованную PROC с началом $'+address.toString(16).toUpperCase()+' на весь выбранный диапазон. Начало должно быть $'+address.toString(16).toUpperCase()+', конец $'+range.end.toString(16).toUpperCase()+'. Обязательно включи её в labels.'};
}
type ProcedureResult={text:string;title?:string;suggestions?:AiSuggestion[];diagnostics?:{code:string;reason?:string}[]};
export function validateProcedureResult<T extends ProcedureResult>(input:ReturnType<typeof procedureAnalysisInput>,result:T):T{
 const proposals=result.suggestions||[];
 const details={address:input.address,end:input.end,proposals};
 if(result.diagnostics?.some(d=>d.code==='invalid_json'))throw new AnalysisResultError('invalid_json','ИИ вернул неверный JSON.',details);
 const root=proposals.find(l=>l.address===input.address&&['PROC','LABEL'].includes(l.type));
 if(!root){
  const invalid=result.diagnostics?.find(d=>['invalid_name','invalid_address','invalid_range'].includes(d.code));
  if(invalid)throw new AnalysisResultError(invalid.code,invalid.reason||'ИИ предложил некорректную метку процедуры.',details);
  throw new AnalysisResultError('missing_entry_label','ИИ не предложил метку входа процедуры.',details);
 }
 const name=normalizedName(root.name);
 if(!name)throw new AnalysisResultError('invalid_name','ИИ предложил недопустимое имя процедуры.',{...details,name:root.name});
 if(!Number.isInteger(root.end)||root.end<root.address||root.end>input.end)throw new AnalysisResultError('invalid_range','ИИ предложил неправильный диапазон процедуры.',{...details,proposedEnd:root.end});
 if(!result.text?.trim())throw new AnalysisResultError('empty_analysis','ИИ не вернул описание процедуры.',details);
 return {...result,suggestions:proposals.map(l=>({...l,name:normalizedName(l.name)||l.name}))};
}
export function applyProcedureAnalysis(labels:Label[],input:ReturnType<typeof procedureAnalysisInput>,result:{text:string;title?:string;suggestions?:AiSuggestion[]},snapshot:Snapshot){
 const active=visibleLabels(labels,snapshot).filter(l=>l.space==='cpu');
 const existing=active.find(l=>l.address===input.address&&l.type!=='COMMENT');
 if(existing&&(JSON.stringify(existing)!==input.rootLabel||labelDocumented(existing)||!['PROC','LABEL'].includes(existing.type)))throw Error('По этому адресу уже появилась метка. Повторите действие после обновления графа.');
 result=validateProcedureResult(input,result);
 const proposals=result.suggestions||[];
 const root=proposals.find(l=>l.address===input.address&&['PROC','LABEL'].includes(l.type))!;
 const name=root.name;
 const occupied=new Set(active.filter(l=>l.address!==input.address).map(l=>l.name.toUpperCase()));
 const rootName=availableName(name,input.address,occupied);
 const comment=active.find(l=>l.address===input.address&&l.type==='COMMENT');
 const base=existing||comment;
 const procedure:Label={...(base||{}),id:base?.id||crypto.randomUUID(),name:rootName,type:'PROC',space:'cpu',address:input.address,end:input.end,memoryScope:base?.memoryScope||input.memoryScope,title:result.title||root.title||root.comment,description:result.text.trim(),comment:result.text.trim(),aiRole:'symbol',aiAnalyzedAt:new Date().toISOString(),extentUnknown:false};
 const valid=proposals.filter(l=>!(/^(DATA|SCREEN|MUSIC)/.test(l.type))&&l.address!==input.address&&l.address>=input.address&&l.end<=input.end&&l.end>=l.address&&!(l.type==='PROC'&&l.extentUnknown)&&input.rows.some(r=>r.address===l.address)&&input.rows.some(r=>r.address+r.size-1===l.end));
 // Preserve current annotations and suppress duplicate starts, including unscoped labels.
 const normalized=valid.flatMap(l=>{
  const name=normalizedName(l.name);
  return name?[{...l,name}]:[];
 });
 // Choose addresses first; a reused name gets a safe suffix instead of dropping the annotation.
 const additions=uniqueProposals(normalized,active.map(l=>({...l,name:'',memoryScope:input.memoryScope})),input.memoryScope).map(l=>({id:crypto.randomUUID(),name:availableName(l.name,l.address,occupied),type:l.type,address:l.address,end:l.end,space:'cpu' as const,memoryScope:input.memoryScope,title:l.title||l.comment,description:l.description||l.comment,comment:l.description||l.comment,aiRole:l.role,extentUnknown:l.extentUnknown}));
 return [...labels.filter(l=>l.id!==base?.id),procedure,...additions];
}
