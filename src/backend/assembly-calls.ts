import {decode,hex} from './disassemble';
import {resolveSymbol} from './library';
import {scopeMatches} from './memoryScope';
import {findProcedureEnd} from './procedure-end';
import type {Label,Snapshot} from './types';
import type {ResearchRow} from './research';
export function assemblyCallContext(rows:ResearchRow[],labels:Label[],snapshot:Snapshot){
 if(!rows.length)return '';
 const memory=snapshot.cpu,active=labels.filter(l=>l.space==='cpu'&&scopeMatches(l.memoryScope,l.address,snapshot));
 const data=active.filter(l=>/^(DATA|SCREEN|MUSIC)/.test(l.type));
 const start=rows[0].address,end=rows.at(-1)!.address+rows.at(-1)!.size-1;
 const caption=(address:number)=>{const entry=resolveSymbol(address,'cpu',active,snapshot);return '$'+hex(address)+(entry?' '+entry.name+(entry.description?' — '+entry.description.slice(0,180):''):'');};
 const incoming:string[]=[],edges:{site:number;target:number;owner?:Label}[]=[];
 // Simple byte search also finds calls in unannotated code; these are candidates, not proof of execution.
 for(let a=0;a<memory.length-2;a++){
  const opcode=memory[a];if(opcode!==0xcd&&(opcode&0xc7)!==0xc4)continue;
  const target=memory[a+1]|memory[a+2]<<8;if(data.some(l=>a>=l.address&&a<=l.end))continue;
  const owner=active.filter(l=>l.type==='PROC'&&!l.extentUnknown&&l.address<=a&&l.end>=a).sort((x,y)=>x.end-x.address-(y.end-y.address))[0];
  edges.push({site:a,target,owner});
 }
 for(const edge of edges.filter(e=>e.target>=start&&e.target<=end)){
  const caller=caption(edge.owner?.address??edge.site)+' [вызов $'+hex(edge.site)+']';
  const parents=edge.owner?edges.filter(e=>e.target===edge.owner!.address):[];
  if(parents.length)for(const parent of parents.slice(0,16))incoming.push(caption(parent.owner?.address??parent.site)+' [вызов $'+hex(parent.site)+'] → '+caller+' → '+caption(edge.target));
  else incoming.push(caller+' → '+caption(edge.target)+(edge.owner?'':' [границы вызывающей процедуры неизвестны]'));
 }
 const direct=[...new Set(rows.filter(r=>r.kind==='code'&&r.call&&r.target!==undefined).map(r=>r.target!))];
 const outgoing=direct.slice(0,24).map(target=>{
  const proc=active.find(l=>l.type==='PROC'&&!l.extentUnknown&&l.address===target);
  const range=proc?{start:target,end:proc.end}:findProcedureEnd(memory,target,active);
  const children=new Set<number>();
  if(range)for(let a=target,n=0;a<=range.end&&n<2048;n++){
   if(data.some(l=>a>=l.address&&a<=l.end))break;
   const row=decode(memory,a);if(row.call&&row.target!==undefined)children.add(row.target);a+=row.size;
  }
  return caption(start)+' → '+caption(target)+(children.size?' → ['+[...children].slice(0,16).map(caption).join('; ')+(children.size>16?'; …':'')+']':range?'':' [следующий уровень не определён]');
 });
 return 'Контекст прямых вызовов (только адреса и метки; поиск по текущей памяти, совпадения в неразмеченных байтах могут быть данными; косвенные вызовы не включены):\nКто вызывает выделение, два уровня:\n'+(incoming.slice(0,24).join('\n')||'Прямые вызовы не найдены')+(incoming.length>24?'\n… показано 24 из '+incoming.length:'')+'\nКого вызывает выделение, два уровня:\n'+(outgoing.join('\n')||'Прямые вызовы не найдены')+(direct.length>24?'\n… показано 24 из '+direct.length:'');
}
