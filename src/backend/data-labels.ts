import {sameScope} from './memoryScope';
import type {Label,MemoryScope} from './types';
import type {DataLabelProposal} from '../components/DataTypeAnalysis';
export function applyDataLabels(labels:Label[],proposals:DataLabelProposal[],memoryScope?:MemoryScope){
 const next=[...labels];for(const proposal of proposals){
  const normalized=proposal.name.trim().toUpperCase();if(!/^[A-Z_][A-Z0-9_]{0,63}$/.test(normalized))throw Error('Недопустимое имя метки данных: '+proposal.name);
  const occupied=(name:string)=>next.some(l=>l.space==='cpu'&&sameScope(l.memoryScope,memoryScope)&&l.name.toUpperCase()===name&&l.address!==proposal.address);
  let name=normalized;if(occupied(name)){const suffix='_'+proposal.address.toString(16).toUpperCase().padStart(4,'0');name=normalized.slice(0,64-suffix.length)+suffix;for(let n=2;occupied(name);n++){const ending=suffix+'_'+n;name=normalized.slice(0,64-ending.length)+ending;}}
  const i=next.findIndex(l=>l.space==='cpu'&&l.address===proposal.address&&sameScope(l.memoryScope,memoryScope));const value={...(i>=0?next[i]:{}),...proposal,name,id:i>=0?next[i].id:crypto.randomUUID(),space:'cpu' as const,memoryScope,aiRole:'symbol',extentUnknown:false};if(i>=0)next[i]=value;else next.push(value);
 }return next.sort((a,b)=>a.address-b.address);
}
