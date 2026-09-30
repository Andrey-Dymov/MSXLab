import {sameScope} from './memoryScope';
import type {Label,MemoryScope} from './types';
import type {DataLabelProposal} from '../components/DataTypeAnalysis';
export function applyDataLabels(labels:Label[],proposals:DataLabelProposal[],memoryScope?:MemoryScope){
 for(const proposal of proposals)if(labels.some(l=>l.space==='cpu'&&sameScope(l.memoryScope,memoryScope)&&l.name===proposal.name&&l.address!==proposal.address))throw Error('Имя метки уже занято: '+proposal.name);
 const next=[...labels];for(const proposal of proposals){const i=next.findIndex(l=>l.space==='cpu'&&l.address===proposal.address&&sameScope(l.memoryScope,memoryScope));const value={...(i>=0?next[i]:{}),...proposal,id:i>=0?next[i].id:crypto.randomUUID(),space:'cpu' as const,memoryScope,aiRole:'symbol',extentUnknown:false};if(i>=0)next[i]=value;else next.push(value);}return next.sort((a,b)=>a.address-b.address);
}
