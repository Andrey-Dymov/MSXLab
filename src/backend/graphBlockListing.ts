import type {DemoNode} from './demoCallGraph';
import type {Label,Project,Snapshot} from './types';
import {visibleLabels} from './visibleLabels';
import {researchIndex,researchListing,isData} from './research';
import {findProcedureEnd} from './procedure-end';

/** Use the assembler's annotated listing, bounded to the selected graph block. */
export function graphBlockListing(node:DemoNode,project:Project,snapshot:Snapshot){
 const labels=visibleLabels(project.labels,snapshot).filter(l=>l.space==='cpu');
 const label=labels.find(l=>l.id===node.labelId)??labels.find(l=>l.address===node.address&&(node.kind==='data'?isData(l):l.type==='PROC'||l.type==='LABEL'));
 const start=node.address,limit=Math.min(65535,snapshot.cpu.length-1);
 let end:number,estimated=false;
 if(label&&!label.extentUnknown&&(label.type==='PROC'||isData(label)||label.end>label.address))end=label.end;
 else if(node.kind==='data')end=node.end??start;
 else{
  const found=findProcedureEnd(snapshot.cpu,start,labels);
  if(found)end=found.end;
  else{
   const next=labels.filter(l=>l.address>start&&l.type!=='COMMENT'&&l.type!=='AREA').reduce((first,l)=>Math.min(first,l.address),65536);
   end=Math.min(start+63,next-1);estimated=true;
  }
 }
 end=Math.max(start,Math.min(end,limit));
 const listingLabels:Label[]=node.kind==='data'&&!labels.some(l=>isData(l)&&l.address<=start&&l.end>=end)
  ? [...labels,{id:'graph-preview-data',name:'',address:start,end,space:'cpu',type:'DATA',comment:'',memoryScope:node.memoryScope}]
  : labels;
 const rows=start<=limit?researchListing(snapshot.cpu,start,researchIndex(listingLabels),65536,end):[];
 return {rows,labels:listingLabels,label,start,end,estimated};
}
