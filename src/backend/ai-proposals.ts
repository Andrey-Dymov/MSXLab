import type {AiSuggestion,Label,MemoryScope} from './types';
import {sameScope} from './memoryScope';
export function proposalPriority(type:string){
 if(type==='PROC')return 50;
 if(/^(DATA(?: |$)|SCREEN$|MUSIC$)/.test(type))return 40;
 if(type==='AREA')return 30;
 if(type==='LABEL')return 20;
 return 10;
}
/** One new annotation per start address; existing user annotations are preserved. */
export function uniqueProposals(items:AiSuggestion[],labels:Label[],scope?:MemoryScope){
 const existing=labels.filter(l=>l.space==='cpu'&&sameScope(l.memoryScope,scope)&&l.aiRole!=='summary');
 const chosen=new Map<number,AiSuggestion>();
 for(const item of items){
  if(existing.some(l=>l.address===item.address||l.name===item.name))continue;
  const previous=chosen.get(item.address);
  if(!previous||proposalPriority(item.type)>proposalPriority(previous.type))chosen.set(item.address,item);
 }
 return [...chosen.values()].sort((a,b)=>a.address-b.address);
}
