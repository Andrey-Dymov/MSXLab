import {decode} from './disassemble';
import type {Label} from './types';
/** Bounded control-flow search; calls are not followed into their callees. */
export function findProcedureEnd(memory:number[],start:number,labels:Label[]){
 const proc=labels.filter(l=>l.type==='PROC'&&!l.extentUnknown&&l.address<=start&&l.end>=start).sort((a,b)=>a.end-a.address-(b.end-b.address))[0];
 const ceiling=Math.min(65535,proc?.end??start+4095),queue=[start],seen=new Set<number>();let end=start,exits=0;
 while(queue.length&&seen.size<2048){
  const address=queue.pop()!;if(seen.has(address))continue;seen.add(address);
  if(address<start||address>ceiling)return null;
  if(labels.some(l=>/^(DATA|SCREEN|MUSIC)/.test(l.type)&&l.address<=address&&l.end>=address))return null;
  const row=decode(memory,address),next=address+row.size;if(next-1>ceiling||row.text.startsWith('DB '))return null;end=Math.max(end,next-1);
  if(/^RET(?:I|N)?(?: |$)/.test(row.text)){exits++;if(/^RET /.test(row.text))queue.push(next);continue;}
  if(/^JP \(/.test(row.text)){exits++;continue;}
  if(/^(JP|JR|DJNZ)\b/.test(row.text)&&row.target!==undefined){
   const target=row.target,conditional=/^(?:JP|JR) [A-Z]+,/.test(row.text)||row.text.startsWith('DJNZ');
   const external=target<start||target>ceiling||labels.some(l=>l.type==='PROC'&&l.address===target&&target!==start&&target!==proc?.address)||(!proc&&row.text.startsWith('JP ')&&Math.abs(target-next)>512);
   if(external)exits++;else queue.push(target);
   if(conditional)queue.push(next);
   continue;
  }
  queue.push(next);
 }
 return queue.length||!exits?null:{start,end};
}
