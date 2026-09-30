import {findProcedureEnd} from './procedure-end';
import {researchIndex,researchListing} from './research';
import {assemblyContext} from './assembly-context';
import {scopeMatches} from './memoryScope';
import {uniqueProposals} from './ai-proposals';
import type {Label,Snapshot,AiSuggestion,MemoryScope} from './types';
export function procedureAnalysisInput(address:number,labels:Label[],snapshot:Snapshot){
 const active=labels.filter(l=>l.space==='cpu'&&scopeMatches(l.memoryScope,l.address,snapshot));
 const range=findProcedureEnd(snapshot.cpu,address,active);
 if(!range)throw Error('Не удалось определить конец процедуры по RET или конечному переходу.');
 const rows=researchListing(snapshot.cpu,address,researchIndex(active),4096,range.end);
 if(!rows.length||rows.some(r=>r.kind!=='code')||rows.at(-1)!.address+rows.at(-1)!.size-1!==range.end)throw Error('В диапазоне процедуры обнаружены данные или неизвестные команды.');
 const column=snapshot.memorySlots?.columns.find(c=>c.activePages.includes(address>>>14));
 const memoryScope:MemoryScope|undefined=column?{primary:column.primary,secondary:column.secondary,...(column.bankCount?{bank:column.banks?.[address>>>14]}:{})}:undefined;
 return {address,end:range.end,rows,memoryScope,context:assemblyContext(rows,labels,snapshot)+'\n\nАвтоматическое распознавание безымянной процедуры. Предложи именованную PROC с началом $'+address.toString(16).toUpperCase()+' на весь выбранный диапазон. Обязательно включи её в suggestions.'};
}
export function applyProcedureAnalysis(labels:Label[],input:ReturnType<typeof procedureAnalysisInput>,result:{text:string;title?:string;suggestions?:AiSuggestion[]},snapshot:Snapshot){
 const active=labels.filter(l=>l.space==='cpu'&&scopeMatches(l.memoryScope,l.address,snapshot));
 const existing=active.find(l=>l.address===input.address&&l.type!=='COMMENT');
 if(existing)throw Error('По этому адресу уже появилась метка. Повторите действие после обновления графа.');
 const root=result.suggestions?.find(l=>l.address===input.address&&/^[A-Z][A-Z0-9_]{1,63}$/.test(l.name));
 if(!root||!result.text.trim())throw Error('ИИ не предложил имя процедуры. Попробуйте ещё раз.');
 if(active.some(l=>l.address!==input.address&&l.name===root.name))throw Error('Предложенное имя уже используется другой меткой.');
 const comment=active.find(l=>l.address===input.address&&l.type==='COMMENT');
 const procedure:Label={...(comment||{}),id:comment?.id||crypto.randomUUID(),name:root.name,type:'PROC',space:'cpu',address:input.address,end:input.end,memoryScope:comment?.memoryScope||input.memoryScope,title:result.title||root.title||root.comment,description:result.text.trim(),comment:result.text.trim(),aiRole:'symbol',extentUnknown:false};
 const valid=(result.suggestions||[]).filter(l=>!(/^(DATA|SCREEN|MUSIC)/.test(l.type))&&l.address!==input.address&&l.address>=input.address&&l.end<=input.end&&l.end>=l.address&&!(l.type==='PROC'&&l.extentUnknown)&&input.rows.some(r=>r.address===l.address)&&input.rows.some(r=>r.address+r.size-1===l.end));
 // Preserve current annotations and suppress duplicate starts, including unscoped labels.
 const additions=uniqueProposals(valid,active.map(l=>({...l,memoryScope:input.memoryScope})),input.memoryScope).filter(l=>l.name!==root.name).map(l=>({id:crypto.randomUUID(),name:l.name,type:l.type,address:l.address,end:l.end,space:'cpu' as const,memoryScope:input.memoryScope,title:l.title||l.comment,description:l.description||l.comment,comment:l.description||l.comment,aiRole:l.role,extentUnknown:l.extentUnknown}));
 return [...labels.filter(l=>l.id!==comment?.id),procedure,...additions];
}
