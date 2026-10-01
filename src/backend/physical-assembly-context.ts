import {visibleLabels} from './visibleLabels';
import type {Label,MemoryScope,MemorySlotColumn,Snapshot} from './types';

/** A view of one physical slot, independent of the CPU's current mapper selection. */
export function buildPhysicalAssemblyContext(
 snapshot:Snapshot,slot:MemorySlotColumn,page:number,bank:number,
 memory:readonly number[],labels:readonly Label[],
):{snapshot:Snapshot;labels:Label[];scope:MemoryScope}{
 if(!Number.isInteger(page)||page<0||page>3)throw new RangeError('Invalid physical memory page');
 const mapped=!!slot.bankCount;
 const scope:MemoryScope={primary:slot.primary,secondary:slot.secondary,...(mapped?{bank}:{})};
 const available=[0,1,2,3].filter(p=>slot.kind!=='empty'&&slot.start!==null&&slot.end!==null&&slot.start<=p*0x4000+0x3fff&&slot.end>=p*0x4000);
 const selectedPages=new Set(available);
 const cloneColumn=(c:MemorySlotColumn):MemorySlotColumn=>({...c,activePages:[...c.activePages],...(c.banks?{banks:[...c.banks]}:{})});
 const selected=cloneColumn(slot);
 selected.activePages=available;
 if(mapped){selected.banks=Array.from({length:4},(_,p)=>selectedPages.has(p)?bank:(slot.banks?.[p]??0));}
 else delete selected.banks;
 const columns=(snapshot.memorySlots?.columns??[]).filter(c=>c.primary!==slot.primary||c.secondary!==slot.secondary).map(c=>({...cloneColumn(c),activePages:c.activePages.filter(p=>!selectedPages.has(p))}));
 columns.push(selected);
 // Preserve the real map only outside this slot's physical address windows.
 const pages:Snapshot['pages']=[];
 for(const entry of snapshot.pages){
  for(let p=0;p<4;p++){
   if(selectedPages.has(p))continue;
   const start=Math.max(entry.start,p*0x4000),end=Math.min(entry.end,p*0x4000+0x3fff);
   if(start<=end)pages.push({...entry,start,end});
  }
 }
 for(const p of available)pages.push({start:Math.max(slot.start!,p*0x4000),end:Math.min(slot.end!,p*0x4000+0x3fff),slot:slot.id,format:slot.format});
 pages.sort((a,b)=>a.start-b.start);
 const view:Snapshot={...snapshot,cpu:[...memory],pages,memorySlots:{primaryConfig:snapshot.memorySlots?.primaryConfig??0,columns}};
 const visible=labels.filter(l=>{
  if(l.space!=='cpu')return false;
  const s=l.memoryScope;
  return !s||(s.primary===scope.primary&&s.secondary===scope.secondary&&(s.bank===undefined||(mapped&&s.bank===bank)));
 }).sort((a,b)=>Number(b.memoryScope?.bank!==undefined)-Number(a.memoryScope?.bank!==undefined)||Number(!!b.memoryScope)-Number(!!a.memoryScope));
 return {snapshot:view,labels:visibleLabels(visible,view),scope};
}
