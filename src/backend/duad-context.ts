import type {Label,MemoryScope,Project,Snapshot} from './types';
import {scopeMatches} from './memoryScope';

type LabelsInput=Pick<Project,'labels'>|readonly Label[];
type ScopeSnapshot=Pick<Snapshot,'memorySlots'>|null|undefined;
export interface DuadSymbol {address:number;name:string}
export interface DuadTypedRange {start:number;end:number;type:1|2|3}
const labelsOf=(input:LabelsInput):readonly Label[]=>Array.isArray(input)?input:(input as Pick<Project,'labels'>).labels;
const validAddress=(n:number)=>Number.isInteger(n)&&n>=0&&n<=65535;
const addressText=(n:number)=>'$'+n.toString(16).toUpperCase().padStart(4,'0');
const priority=(label:Label)=>label.type.toUpperCase()==='PROC'?50:label.type.toUpperCase().startsWith('DATA')?40:label.type.toUpperCase()==='AREA'?30:20;
/** Project labels visible in the current CPU mapping; never mutates project data. */
export function visibleCpuLabels(input:LabelsInput,snapshot?:ScopeSnapshot):Label[]{
 return labelsOf(input).filter(l=>l.space==='cpu'&&validAddress(l.address)&&scopeMatches(l.memoryScope,l.address,snapshot)).sort((a,b)=>a.address-b.address||Number(!!b.memoryScope)-Number(!!a.memoryScope)||priority(b)-priority(a));
}
/** DUAD stores six printable ASCII characters and converts them to uppercase. */
export function collectExistingSymbols(input:LabelsInput,snapshot?:ScopeSnapshot):{symbols:DuadSymbol[];warnings:string[]}{
 const symbols:DuadSymbol[]=[],warnings:string[]=[],addresses=new Map<number,DuadSymbol>(),names=new Map<string,number>();
 for(const label of visibleCpuLabels(input,snapshot)){
  if(label.type.toUpperCase()==='COMMENT')continue;
  const original=label.name.trim();if(!original)continue;
  if(!/^[!-~]+$/.test(original)){warnings.push(`Метка «${original}» (${addressText(label.address)}) пропущена: DUAD поддерживает имена из печатных ASCII-символов без пробелов.`);continue;}
  const name=original.toUpperCase().slice(0,6),existing=addresses.get(label.address);
  if(existing){if(existing.name!==name)warnings.push(`Для ${addressText(label.address)} используется «${existing.name}»; дополнительное имя «${original}» пропущено.`);continue;}
  const occupied=names.get(name);
  if(occupied!==undefined&&occupied!==label.address){warnings.push(`Имена совпадают после сокращения до «${name}»: ${addressText(occupied)} и ${addressText(label.address)}. Метка «${original}» пропущена.`);continue;}
  if(original.length>6)warnings.push(`«${original}» (${addressText(label.address)}) сокращено для DUAD до «${name}». Имя в проекте сохранено.`);
  const symbol={address:label.address,name};symbols.push(symbol);addresses.set(label.address,symbol);names.set(name,label.address);
 }
 return {symbols,warnings};
}
/** Only supported typed data are converted; thematic AREA never means DEFS. */
export function collectTypedRanges(input:LabelsInput,snapshot?:ScopeSnapshot):{typedRanges:DuadTypedRange[];warnings:string[]}{
 const typedRanges:DuadTypedRange[]=[],warnings:string[]=[];
 for(const label of labelsOf(input)){
  if(label.space!=='cpu')continue;
  const type=({'DATA DB':1,'DATA DW':2,'DATA MSG':3} as const)[label.type.trim().toUpperCase() as 'DATA DB'|'DATA DW'|'DATA MSG'];
  if(!type)continue;
  if(!validAddress(label.address)||!validAddress(label.end)||label.end<label.address){warnings.push(`Некорректные границы данных «${label.name}» пропущены.`);continue;}
  if(type===2&&label.dataFormat&&/be$/.test(label.dataFormat)){warnings.push(`«${label.name}» пропущено: DUAD читает слова в порядке little-endian, а метка использует ${label.dataFormat}.`);continue;}
  // A scoped interval can cross pages mapped to different slots/banks.
  const parts:DuadTypedRange[]=[];
  for(let page=label.address>>>14;page<=(label.end>>>14);page++){
   const start=Math.max(label.address,page<<14),end=Math.min(label.end,(page<<14)+16383);
   if(!scopeMatches(label.memoryScope,start,snapshot))continue;
   const previous=parts.at(-1);if(previous&&previous.end+1===start)previous.end=end;else parts.push({start,end,type});
  }
  typedRanges.push(...parts);
 }
 typedRanges.sort((a,b)=>a.start-b.start||a.end-b.end);
 for(let i=0;i<typedRanges.length;i++)for(let j=0;j<i;j++)if(typedRanges[j].end>=typedRanges[i].start){warnings.push(`Диапазоны данных ${addressText(typedRanges[j].start)}–${addressText(typedRanges[j].end)} и ${addressText(typedRanges[i].start)}–${addressText(typedRanges[i].end)} пересекаются; используется первый подходящий.`);break;}
 return {typedRanges,warnings};
}
function activeScope(address:number,snapshot?:ScopeSnapshot):MemoryScope|undefined{
 const page=address>>>14,column=snapshot?.memorySlots?.columns.find(c=>c.activePages.includes(page));
 if(!column)return undefined;
 const bank=column.bankCount?column.banks?.[page]:undefined;
 return {primary:column.primary,secondary:column.secondary,...(bank===undefined?{}:{bank})};
}
/** Add generated address symbols without overwriting any existing visible annotation. */
export function mergeGeneratedSymbols(projectLabels:readonly Label[],autosymbols:readonly DuadSymbol[],snapshot?:ScopeSnapshot):{labels:Label[];added:number;warnings:string[]}{
 const labels=[...projectLabels],warnings:string[]=[];let added=0;
 for(const symbol of autosymbols){
  if(!validAddress(symbol.address)){warnings.push('Автоматическая метка с некорректным адресом пропущена.');continue;}
  const expected='L0'+symbol.address.toString(16).toUpperCase().padStart(4,'0');
  if(symbol.name.toUpperCase()!==expected){warnings.push(`Метка «${symbol.name}» (${addressText(symbol.address)}) не является автоматическим именем DUAD и не сохранена.`);continue;}
  if(labels.some(l=>l.space==='cpu'&&l.address===symbol.address&&scopeMatches(l.memoryScope,symbol.address,snapshot)))continue;
  if(labels.some(l=>l.space==='cpu'&&l.name.toUpperCase()===expected&&l.address!==symbol.address&&scopeMatches(l.memoryScope,l.address,snapshot))){warnings.push(`Имя «${expected}» уже используется по другому видимому адресу; автоматическая метка не сохранена.`);continue;}
  const memoryScope=activeScope(symbol.address,snapshot);
  labels.push({id:crypto.randomUUID(),name:expected,address:symbol.address,end:symbol.address,space:'cpu',type:'LABEL',title:'Адресный символ DUAD',description:'Автоматически распознанная адресная ссылка первого прохода DUAD.',comment:'Автоматически распознанная адресная ссылка первого прохода DUAD.',aiRole:'symbol',extentUnknown:false,...(memoryScope?{memoryScope}:{})});added++;
 }
 return {labels,added,warnings};
}
