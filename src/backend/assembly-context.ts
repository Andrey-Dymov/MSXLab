import {labelTitle,labelDescription} from './labelText';
import {assemblyCallContext} from './assembly-calls';
import {scopeMatches,scopeCaption} from './memoryScope';
import {hex} from './disassemble';
import {resolveSymbol,symbolizeInstruction} from './library';
import type {ResearchRow} from './research';
import type {Label,Snapshot} from './types';

export function assemblyContext(rows:ResearchRow[],labels:Label[],snapshot?:Snapshot){
 const candidates=[...labels,...rows.flatMap(row=>[...row.labels,...(row.block?[row.block]:[])])];
 const annotations=[...new Map(candidates.filter(label=>label.space==='cpu'&&rows.some(row=>label.address<=row.address+row.size-1&&label.end>=row.address&&(!snapshot||scopeMatches(label.memoryScope,Math.max(label.address,row.address),snapshot)))).map(label=>[label.id,label])).values()].sort((a,b)=>a.address-b.address||a.end-b.end||a.name.localeCompare(b.name));
 const context=annotations.length?'Существующая разметка выделенной области (включая охватывающие и пересекающиеся блоки):\n'+annotations.map(label=>JSON.stringify({name:label.name,type:label.type,start:'$'+hex(label.address),end:label.extentUnknown?null:'$'+hex(label.end),role:label.aiRole||null,memory:scopeCaption(label.memoryScope),title:labelTitle(label),description:labelDescription(label),mergedFrom:label.mergedAnnotations?.map(l=>({name:l.name,type:l.type,start:'$'+hex(l.address),end:l.extentUnknown?null:'$'+hex(l.end),title:labelTitle(l)}))})).join('\n'):'В выделенной области существующей разметки нет.';
 const code=rows.map(row=>{
  const symbol=row.kind==='code'?symbolizeInstruction(row,labels,snapshot):undefined;
  const lines=[`Байты команды: ${hex(row.address)}–${hex(row.address+row.size-1)}`,`${hex(row.address)}: ${symbol?symbol.before+symbol.name+symbol.after:row.text}`];
  if(symbol){
   lines.push(`Числовые операнды для проверки: ${row.text}`);
   lines.push(`Ссылка: ${symbol.name} = $${hex(symbol.address)}${symbol.description?' — '+symbol.description:''}`);
  }
  // Register-pair constants often point to tables, although the UI keeps them numeric.
  const pointer=/^LD (?:HL|DE|BC|IX|IY),\$?([0-9A-F]{4})$/i.exec(row.text);
  if(pointer){const address=parseInt(pointer[1],16),entry=resolveSymbol(address,'cpu',labels,snapshot);if(entry)lines.push(`Адрес данных: ${entry.name} = $${hex(address)}${entry.description?' — '+entry.description:''}`);}
  return lines.join('\n');
 }).join('\n\n');
 return context+(snapshot?'\n\n'+assemblyCallContext(rows,labels,snapshot):'')+'\n\nКод выделенной области:\n'+code;
}
