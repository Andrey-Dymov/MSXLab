import {scopeMatches} from './memoryScope';
import {mergeSameAddressLabels} from './labelMerge';
import type {Label,MemoryScope,Snapshot} from './types';
type Mapping=Pick<Snapshot,'memorySlots'>;
export function memoryScopeAt(address:number,snapshot?:Mapping|null):MemoryScope|undefined{
 const page=address>>>14,column=snapshot?.memorySlots?.columns.find(c=>c.activePages.includes(page));
 return column?{primary:column.primary,secondary:column.secondary,...(column.bankCount?{bank:column.banks?.[page]}:{})}:undefined;
}
/** Scope-specific records shadow CPU-wide records at the same start, without deleting either. */
export function visibleLabels(labels:Label[],snapshot?:Mapping|null){
 const active=labels.filter(l=>scopeMatches(l.memoryScope,l.address,snapshot));
 const rank=(l:Label)=>!l.memoryScope?0:l.memoryScope.bank===undefined?1:2;
 const best=new Map<string,number>();
 const key=(l:Label)=>JSON.stringify([l.space,l.address]);
 for(const l of active)best.set(key(l),Math.max(best.get(key(l))??0,rank(l)));
 return active.filter(l=>rank(l)===best.get(key(l)));
}
/** Only the caller's independently verified CPU/physical aliases may be consolidated. */
export function mergeVerifiedLabelAliases(labels:Label[],pairs:{cpuId:string;physicalId:string}[]){
 const next=[...labels];
 for(const pair of pairs){
  const cpu=next.find(l=>l.id===pair.cpuId),physical=next.find(l=>l.id===pair.physicalId);
  if(!cpu||!physical||cpu.memoryScope||!physical.memoryScope||cpu.space!=='cpu'||physical.space!=='cpu'||cpu.address!==physical.address||cpu.end!==physical.end||cpu.type!==physical.type)throw Error('Labels are not equivalent CPU/physical records');
  const merged=mergeSameAddressLabels([physical,{...cpu,memoryScope:physical.memoryScope}])[0];
  merged.mergedAnnotations=[physical,...(physical.mergedAnnotations||[]),cpu,...(cpu.mergedAnnotations||[])];
  next.splice(next.indexOf(physical),1,merged);next.splice(next.indexOf(cpu),1);
 }
 return next;
}
