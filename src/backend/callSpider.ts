import {decode} from './disassemble';
import {findProcedureEnd} from './procedure-end';
import {scopeMatches} from './memoryScope';
import {resolveSymbol} from './library';
import {labelTitle,labelDescription} from './labelText';
import {labelSection,type LabelSection} from './labelSections';
import type {Label,Snapshot} from './types';
export interface SpiderNode {id:string;address:number;name:string;title:string;description:string;layer:number;siteOnly:boolean;named:boolean;section:LabelSection}
export type SpiderEdgeKind='call'|'jp'|'jr';
export interface SpiderEdge {kind:SpiderEdgeKind;from:string;to:string;sites:number[];candidate:boolean}
export function callSpider(memory:number[],labels:Label[],address:number,snapshot?:Snapshot,limit=24){
 const active=labels.filter(l=>l.space==='cpu'&&(!snapshot||scopeMatches(l.memoryScope,l.address,snapshot)));
 const data=active.filter(l=>/^(DATA|SCREEN|MUSIC)/.test(l.type));
 const procedures=active.filter(l=>l.type==='PROC');
 const owner=(site:number)=>procedures.filter(l=>!l.extentUnknown&&site>=l.address&&site<=l.end).sort((a,b)=>(a.end-a.address)-(b.end-b.address))[0];
 const rootLabel=owner(address)||active.find(l=>l.address===address&&l.type!=='COMMENT');
 const rootAddress=rootLabel?.address??address;
 const node=(target:number,layer:number,siteOnly=false):SpiderNode=>{
  const label=active.find(l=>l.address===target&&l.type!=='COMMENT');const symbol=resolveSymbol(target,'cpu',active,snapshot);
  return {id:layer+':'+target+':'+siteOnly,address:target,layer,siteOnly,named:!!(label?.name||symbol?.name),section:labelSection(label||owner(target)||{id:'',name:'',address:target,end:target,space:'cpu',type:'LABEL',comment:''},snapshot),name:label?.name||symbol?.name||(siteOnly?'Переход из $':'$')+target.toString(16).toUpperCase().padStart(4,'0'),title:label?labelTitle(label):'',description:label?labelDescription(label):symbol?.description||''};
 };
 const root=node(rootAddress,0),nodes:SpiderNode[]=[root],edges:SpiderEdge[]=[];
 const decoded=new Map<number,{sites:number;target:number;kind:SpiderEdgeKind}[]>();
 function outgoing(target:number){
  if(decoded.has(target))return decoded.get(target)!;
  const label=procedures.find(l=>l.address===target&&!l.extentUnknown);
  const range=label?{end:label.end}:findProcedureEnd(memory,target,active);
  const found:{sites:number;target:number;kind:SpiderEdgeKind}[]=[];
  const pending=range?[target]:[],visited=new Set<number>();
  while(pending.length&&visited.size<2048){
   let a=pending.pop()!;
   while(range&&a>=target&&a<=range.end&&a<memory.length&&!visited.has(a)&&visited.size<2048){
    if(data.some(l=>a>=l.address&&a<=l.end))break;
    visited.add(a);const instruction=decode(memory,a);
    if(a+instruction.size-1>range.end)break;
    if(instruction.target!==undefined)found.push({sites:a,target:instruction.target,kind:instruction.call?'call':/^JP\b/.test(instruction.text)?'jp':'jr'});
    if(!instruction.call&&instruction.target!==undefined){
     if(instruction.target>=target&&instruction.target<=range.end)pending.push(instruction.target);
     if(/^(JP|JR) \$?[0-9A-F]{4}$/.test(instruction.text))break;
    }
    if(/^(RET|RETI|RETN)$/.test(instruction.text)||/^JP \(/.test(instruction.text)||instruction.text==='HALT'||instruction.text.startsWith('DB '))break;
    a+=instruction.size||1;
   }
  }
  decoded.set(target,found);return found;
 }
 const allCalls:{site:number;target:number;kind:SpiderEdgeKind;owner?:Label;candidate:boolean}[]=[];
 function callSites(label:Label){return new Set(outgoing(label.address).map(call=>call.sites));}
 for(let site=0;site<memory.length;site++){
  const op=memory[site];const rst=(op&0xc7)===0xc7;const jp=op===0xc3||(op&0xc7)===0xc2,jr=op===0x18||(op&0xe7)===0x20||op===0x10;if(op!==0xcd&&(op&0xc7)!==0xc4&&!rst&&!jp&&!jr)continue;
  const instruction=decode(memory,site);if(instruction.target===undefined||site+instruction.size>memory.length)continue;
  if(data.some(l=>site>=l.address&&site<=l.end))continue;
  const parent=owner(site);if(parent&&!callSites(parent).has(site))continue;
  allCalls.push({site,target:instruction.target,kind:instruction.call?'call':jp?'jp':'jr',owner:parent,candidate:!parent});
 }
 let omitted=0;
 function add(parent:SpiderNode,layer:number,direction:'in'|'out'){
  const grouped=new Map<string,{address:number;kind:SpiderEdgeKind;sites:number[];candidate:boolean;siteOnly:boolean}>();
  const relations=direction==='in'?allCalls.filter(c=>c.target===parent.address).map(c=>({address:c.owner?.address??c.site,site:c.site,kind:c.kind,candidate:c.candidate,siteOnly:!c.owner})):outgoing(parent.address).map(c=>({address:c.target,site:c.sites,kind:c.kind,candidate:false,siteOnly:false}));
  for(const relation of relations){const item=grouped.get(relation.address+':'+relation.kind)||{address:relation.address,kind:relation.kind,sites:[],candidate:relation.candidate,siteOnly:relation.siteOnly};item.sites.push(relation.site);item.candidate&&=relation.candidate;grouped.set(relation.address+':'+relation.kind,item);}
  const children:SpiderNode[]=[];
  for(const info of [...grouped.values()].sort((a,b)=>a.address-b.address)){
   const target=info.address;
   let child=nodes.find(n=>n.layer===layer&&n.address===target&&n.siteOnly===info.siteOnly);
   if(!child){if(nodes.filter(n=>n.layer===layer).length>=limit){omitted++;continue;}child=node(target,layer,info.siteOnly);nodes.push(child);}
   const from=direction==='in'?child:parent,to=direction==='in'?parent:child;
   edges.push({kind:info.kind,from:from.id,to:to.id,sites:info.sites,candidate:info.candidate});if(!children.includes(child))children.push(child);
  }
  return children;
 }
 const incoming=add(root,-1,'in'),out=add(root,1,'out');
 for(const parent of incoming)if(!parent.siteOnly)add(parent,-2,'in');
 for(const child of out)add(child,2,'out');
 return {root,nodes,edges,omitted};
}
