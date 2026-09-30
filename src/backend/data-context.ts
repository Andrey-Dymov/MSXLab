import {decode,hex} from './disassemble';
import {isData,researchIndex,researchListing} from './research';
import {scopeMatches} from './memoryScope';
import {labelTitle,labelDescription} from './labelText';
import {symbolizeInstruction} from './library';
import type {Label,Snapshot} from './types';
export function dataContext(memory:number[],address:number,labels:Label[],snapshot?:Snapshot){
 const active=labels.filter(l=>l.space==='cpu'&&(!snapshot||scopeMatches(l.memoryScope,l.address,snapshot))),typed=active.filter(l=>isData(l)||l.type==='PROC');
 const own=typed.filter(l=>isData(l)&&l.address<=address&&l.end>=address).sort((a,b)=>a.end-b.end)[0];
 const boundary=Math.min(memory.length,65536,address+512,own?own.end+1:65536,...typed.filter(l=>l.address>address).map(l=>l.address));
 const index=researchIndex(active),references:{site:number;pointer:number;procedure?:Label;candidate:boolean}[]=[];
 const reference=(site:number,candidate:boolean)=>{const row=decode(memory,site);if(site+row.size>memory.length||row.call||row.target!==undefined)return;
  const match=/\(\$?([0-9A-F]{4})\)|^LD (?:HL|DE|BC|IX|IY),\$?([0-9A-F]{4})$/i.exec(row.text);if(!match)return;const pointer=parseInt(match[1]||match[2],16);if(pointer<address||pointer>=boundary)return;
  const procedure=index.procedureAt(site);references.push({site,pointer,procedure,candidate});};
 const visited=new Set<number>();
 for(const proc of index.procedures.filter(l=>!l.extentUnknown))for(const row of researchListing(memory,proc.address,index,65536,proc.end)){visited.add(row.address);if(row.kind==='code')reference(row.address,false);}
 for(let site=0;site<memory.length-2;site++){if(visited.has(site)||index.procedureAt(site)||index.dataAt(site))continue;const op=memory[site];if(![0x01,0x11,0x21,0x31,0x22,0x2a,0x32,0x3a,0xed,0xdd,0xfd].includes(op))continue;reference(site,true);}
 const named=(label?:Label)=>!!label&&!/^(?:PROC|SUBROUTINE|ROUTINE|CALL_TARGET)_[0-9A-F]{4}$/i.test(label.name)&&!/^\$?[0-9A-F]{4}$/i.test(label.name);
 const chosen=references.sort((a,b)=>Number(!named(a.procedure))-Number(!named(b.procedure))||Number(a.candidate)-Number(b.candidate)||a.site-b.site).filter((item,i,all)=>all.findIndex(x=>(named(x.procedure)?x.procedure!.id:x.site)===(named(item.procedure)?item.procedure!.id:item.site))===i).slice(0,5);
 const refs=chosen.map(ref=>{if(named(ref.procedure))return {site:'$'+hex(ref.site),pointer:'$'+hex(ref.pointer),function:{address:'$'+hex(ref.procedure!.address),name:ref.procedure!.name,title:labelTitle(ref.procedure!),description:labelDescription(ref.procedure!)},candidate:ref.candidate};
  // There is no known instruction boundary: retain the longest plausible suffix reaching the reference.
  let previous:ReturnType<typeof researchListing>=[];
  for(let start=ref.procedure?.address??Math.max(0,ref.site-80);start<ref.site;start+=ref.procedure?ref.site-start:1){const rows=researchListing(memory,start,index,80,ref.site-1);if(rows.length&&rows.at(-1)!.address+rows.at(-1)!.size===ref.site&&rows.length>previous.length)previous=rows;}
  const rows=[...previous.slice(-16),{...decode(memory,ref.site),kind:'code' as const,labels:index.labelsIn(ref.site,ref.site+decode(memory,ref.site).size)}];
  return {site:'$'+hex(ref.site),pointer:'$'+hex(ref.pointer),candidate:ref.candidate,note:ref.candidate?'Границы команд вне размеченной процедуры предположительные.':'Код из размеченной процедуры с временным числовым именем.',code:rows.map(row=>{const symbol=symbolizeInstruction(row,active,snapshot);return {address:'$'+hex(row.address),bytes:row.bytes.map(b=>hex(b,2)).join(' '),labels:row.labels.map(l=>({name:l.name,type:l.type,title:labelTitle(l),description:labelDescription(l)})),instruction:symbol?symbol.before+symbol.name+symbol.after:row.text,raw:row.text};})};});
 return {address,end:boundary-1,length:boundary-address,references:refs,totalReferences:references.length,text:JSON.stringify({entry:'$'+hex(address),end:'$'+hex(boundary-1),length:boundary-address,limitReason:boundary<Math.min(memory.length,address+512)?'Известная граница размеченного блока':'Не более 512 байт',existing:active.filter(l=>l.address<boundary&&l.end>=address),bytes:Array.from({length:Math.ceil((boundary-address)/16)},(_,i)=>({address:'$'+hex(address+i*16),hex:memory.slice(address+i*16,Math.min(boundary,address+i*16+16)).map(b=>hex(b,2)).join(' ')})),references:refs,totalReferences:references.length,shownReferences:refs.length})};
}
