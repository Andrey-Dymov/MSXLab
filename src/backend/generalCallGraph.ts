import {graphDataReferences} from './graphDataReferences';
import {labelModule,applyGraphModules} from './modules';
import {decode} from './disassemble';
import {findProcedureEnd} from './procedure-end';
import {visibleLabels,memoryScopeAt} from './visibleLabels';
import {resolveSymbol} from './library';
import {labelTitle,labelDescription,labelDocumented} from './labelText';
import {labelSection,labelSections} from './labelSections';
import type {Label,Snapshot,ProjectModule} from './types';
import type {DemoNode,DemoEdge} from './demoCallGraph';
export interface GeneralGraph {nodes:DemoNode[];edges:DemoEdge[];groupNames:string[]}
/** Static graph of all mapped project procedures, plus their direct and reachable unknown targets. */
export function generalCallGraph(snapshot:Snapshot,labels:Label[],modules:ProjectModule[]=[]):GeneralGraph{
 const active=visibleLabels(labels,snapshot).filter(l=>l.space==='cpu'),memory=snapshot.cpu;
 const procedures=active.filter(l=>l.type==='PROC').sort((a,b)=>(a.end-a.address)-(b.end-b.address));
 const owner=(a:number)=>procedures.find(l=>!l.extentUnknown&&a>=l.address&&a<=l.end);
 const data=active.filter(l=>/^(DATA|SCREEN|MUSIC)/.test(l.type));
 const isData=(a:number)=>data.some(l=>a>=l.address&&a<=l.end);
 const programPages=new Set(procedures.filter(l=>labelSection(l,snapshot)==='program').flatMap(l=>Array.from({length:(l.end>>>14)-(l.address>>>14)+1},(_,i)=>(l.address>>>14)+i)));
 const records=new Map<number,{label?:Label;section:string;kind:'code'|'data'}>(),relations=new Map<string,{from:number;to:number;command:string;kind:DemoEdge['kind'];sites:number[]}>();
 const dataOwner=(a:number)=>data.filter(l=>a>=l.address&&a<=l.end).sort((a,b)=>(a.end-a.address)-(b.end-b.address))[0];
 function relate(from:number,to:number,command:string,kind:DemoEdge['kind'],site:number){const key=from+':'+to+':'+command,previous=relations.get(key);if(previous){if(!previous.sites.includes(site))previous.sites.push(site);}else relations.set(key,{from,to,command,kind,sites:[site]});}
 const queue:number[]=[],processed=new Set<number>();
 function ensure(a:number,asData=false){const canonical=(asData?dataOwner(a)?.address:undefined)??owner(a)?.address??a;if(!records.has(canonical)){const label=(asData?dataOwner(a):undefined)||owner(a)||active.find(l=>l.address===canonical&&!['COMMENT','AREA'].includes(l.type));const section=labelSection(label||{id:'',name:'',type:'LABEL',space:'cpu',address:canonical,end:canonical,comment:''},snapshot);records.set(canonical,{label,section,kind:asData&&!owner(a)?'data':'code'});queue.push(canonical);}return canonical;}
 for(const proc of procedures)ensure(proc.address);
 while(queue.length){
  const start=queue.shift()!;if(processed.has(start))continue;processed.add(start);
  const entry=records.get(start)!;if(entry.kind==='data')continue;const known=entry.label?.type==='PROC'&&!entry.label.extentUnknown;
  if(isData(start)||(!known&&!programPages.has(start>>>14)))continue;
  const range=known?{end:entry.label!.end}:findProcedureEnd(memory,start,active);
  if(!range)continue;
  const pending=[start],visited=new Set<number>();
  while(pending.length){let a=pending.pop()!;const pointers:Record<string,number>={};
   while(a>=start&&a<=range.end&&a<memory.length&&!visited.has(a)){
    if(isData(a)||(a!==start&&procedures.some(l=>l.address===a&&l.address!==start)))break;
    visited.add(a);const row=decode(memory,a);if(a+row.size-1>range.end||row.text.startsWith('DB '))break;
    for(const ref of graphDataReferences(row,pointers)){if(ref.access==='address'&&!dataOwner(ref.address))continue;const from=ensure(owner(a)?.address??start),to=ensure(ref.address,true);if(from!==to)relate(from,to,ref.access==='read'?'Чтение':ref.access==='write'?'Запись':'Адрес',ref.access,a);}
    if(row.target!==undefined){
     const from=owner(a)?.address??start,to=owner(row.target)?.address??row.target;
     if(from!==to&&!isData(to)){ensure(from);ensure(to);const kind=row.call?'call':/^JP\b/.test(row.text)?'jp':'jr';const condition=/^(CALL|JP|JR) ([A-Z]+),/.exec(row.text);const command=(row.text.split(' ')[0])+(condition?','+condition[2]:'');relate(from,to,command,kind,a);}
     if(!row.call&&row.target>=start&&row.target<=range.end)pending.push(row.target);
     if(!row.call&&/^(JP|JR) \$?[0-9A-F]{4}$/.test(row.text))break;
    }
    if(/^(RET|RETI|RETN)$/.test(row.text)||/^JP \(/.test(row.text)||row.text==='HALT')break;
    a+=row.size;
   }
  }
 }
 const addresses=[...records.keys()].sort((a,b)=>a-b),ids=new Map(addresses.map((a,i)=>[a,i]));
 const nodes:DemoNode[]=addresses.map((a,id)=>{const record=records.get(a)!,symbol=resolveSymbol(a,'cpu',active,snapshot),label=record.label;return {id,address:a,group:0,named:!!(label?.name||symbol?.name),name:label?.name||symbol?.name||'$'+a.toString(16).toUpperCase(),title:label?labelTitle(label):symbol?.description.split(/[\n.]/)[0].slice(0,42)||'',kind:record.kind,labelId:label?.id,memoryScope:label?.memoryScope||memoryScopeAt(a,snapshot),end:label?.end??a,documented:label?labelDocumented(label):!!symbol,type:label?.type||(record.kind==='data'?'DATA':'LABEL'),moduleId:label?labelModule(label,active,modules)?.id:undefined,section:record.section};});
 const edges:DemoEdge[]=[...relations.values()].map(e=>({...e,from:ids.get(e.from)!,to:ids.get(e.to)!}));
 const groupNames:string[]=[];
 // Merge strongly connected sets using an undirected modularity gain. Section
 // boundaries stay fixed; singletons share a separate "without links" group.
 const sourceSections=new Map<number,string>(nodes.map(n=>[n.id,n.section!]));
 const membership=nodes.map(n=>n.id),volume=nodes.map(()=>0),weights=new Map<string,number>();
 for(const e of edges){if(sourceSections.get(e.from)!==sourceSections.get(e.to))continue;volume[e.from]++;volume[e.to]++;const a=Math.min(e.from,e.to),b=Math.max(e.from,e.to),key=a+':'+b;weights.set(key,(weights.get(key)||0)+1);}
 const total=volume.reduce((a,b)=>a+b,0);
 if(total){let changed=true;while(changed){changed=false;let bestGain=0,bestA=-1,bestB=-1;const crosses=new Map<string,number>();for(const [key,w] of weights){const [na,nb]=key.split(':').map(Number),a=membership[na],b=membership[nb];if(a===b)continue;const k=Math.min(a,b)+':'+Math.max(a,b);crosses.set(k,(crosses.get(k)||0)+w);}for(const [key,w] of crosses){const [a,b]=key.split(':').map(Number),gain=w-1.5*volume[a]*volume[b]/total;if(gain>bestGain){bestGain=gain;bestA=a;bestB=b;}}if(bestA>=0){for(let i=0;i<membership.length;i++)if(membership[i]===bestB)membership[i]=bestA;volume[bestA]+=volume[bestB];volume[bestB]=0;changed=true;}}}
 const clusters=new Map<string,DemoNode[]>();for(const n of nodes){const connected=edges.some(e=>e.from===n.id||e.to===n.id),key=n.section+':'+(n.section!=='program'?'section':connected?membership[n.id]:'isolated');clusters.set(key,[...(clusters.get(key)||[]),n]);}
 const incoming=nodes.map(n=>edges.filter(e=>e.to===n.id).length);
 const ordered=[...clusters.values()].sort((a,b)=>{const sectionOrder=(s:string)=>labelSections.findIndex(x=>x.id===s);return sectionOrder(a[0].section!)-sectionOrder(b[0].section!)||b.length-a.length||a[0].address-b[0].address;});
 for(const members of ordered){const group=groupNames.length,section=labelSections.find(s=>s.id===members[0].section)?.name||'Прочее';const hub=[...members].sort((a,b)=>incoming[b.id]-incoming[a.id]||a.address-b.address).find(n=>n.named);const isolated=members.every(n=>!edges.some(e=>e.from===n.id||e.to===n.id));groupNames.push(section+' · '+(isolated?'Без связей':hub?.title||hub?.name||'$'+members[0].address.toString(16).toUpperCase()));for(const n of members)n.group=group;}
 return applyGraphModules({nodes,edges,groupNames},modules);
}
