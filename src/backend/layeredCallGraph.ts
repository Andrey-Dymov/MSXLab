import * as dagre from '@dagrejs/dagre';
import type {DemoNode,DemoEdge} from './demoCallGraph';
type Point={x:number;y:number};
export const graphEdgeKey=(e:DemoEdge)=>`${e.from}:${e.to}:${e.command}`;
/** Layer each community independently; preserve every edge, including cycles. */
export function layeredCallGraph(nodes:DemoNode[],edges:DemoEdge[],groupNames:string[],headerSpace:number[]=[]){
 const positions:Point[]=nodes.map(()=>({x:0,y:0})),routes=new Map<string,Point[]>();
 const regions=groupNames.map((_,group)=>{
  const members=nodes.filter(n=>n.group===group),internal=edges.filter(e=>nodes[e.from].group===group&&nodes[e.to].group===group&&nodes[e.from].kind!=='data'&&nodes[e.to].kind!=='data');
  const linked=new Set(internal.flatMap(e=>[e.from,e.to]));
  const graph=new dagre.graphlib.Graph();
  graph.setGraph({rankdir:'LR',nodesep:30,ranksep:120,edgesep:16,ranker:'network-simplex'});
  graph.setDefaultEdgeLabel(()=>({}));
  for(const n of members)if(linked.has(n.id))graph.setNode(String(n.id),{width:240,height:42});
  // Layout one connection per pair; keep each command in routes and the displayed graph.
  // Parallel edges in cyclic graphs can produce coincident intersections in Dagre.
  for(const e of internal)graph.setEdge(String(e.from),String(e.to),{weight:e.kind==='call'?2:1});
  if(linked.size)dagre.layout(graph);
  for(const n of members)if(linked.has(n.id)){const p=graph.node(String(n.id));positions[n.id]={x:p.x,y:p.y};}
  for(const e of internal)routes.set(graphEdgeKey(e),graph.edge({v:String(e.from),w:String(e.to)}).points);
  const isolated=members.filter(n=>!linked.has(n.id)&&n.kind!=='data');
  const columns=Math.max(1,Math.ceil(Math.sqrt(isolated.length/2)));
  const baseY=linked.size?(graph.graph().height||0)+100:0;
  isolated.forEach((n,i)=>{positions[n.id]={x:120+(i%columns)*360,y:baseY+21+Math.floor(i/columns)*72};});
  const data=members.filter(n=>n.kind==='data'),dataColumns=Math.max(1,Math.min(5,Math.ceil(Math.sqrt(data.length))));
  const codeBottom=Math.max(0,...members.filter(n=>n.kind!=='data').map(n=>positions[n.id].y))+130;
  data.forEach((n,i)=>{positions[n.id]={x:120+(i%dataColumns)*360,y:codeBottom+Math.floor(i/dataColumns)*72};});
  const xs=members.map(n=>positions[n.id].x),ys=members.map(n=>positions[n.id].y);
  return {members,internal,minX:Math.min(...xs)-150,minY:Math.min(...ys)-100-(headerSpace[group]||0),width:Math.max(...xs)-Math.min(...xs)+300,height:Math.max(...ys)-Math.min(...ys)+160+(headerSpace[group]||0)};
 });
 if(!nodes.length)return {positions,routes};
 // Pack variable-sized areas in rows, rather than reserving the widest column everywhere.
 const target=Math.max(...regions.map(r=>r.width),Math.sqrt(regions.reduce((a,r)=>a+(r.width+260)*(r.height+260),0))*1.4);
 let x=0,y=0,rowHeight=0;
 for(const r of regions){
  if(x&&x+r.width>target){x=0;y+=rowHeight+260;rowHeight=0;}
  const dx=x-r.minX,dy=y-r.minY;
  for(const n of r.members){positions[n.id].x+=dx;positions[n.id].y+=dy;}
  for(const e of r.internal){const key=graphEdgeKey(e);routes.set(key,routes.get(key)!.map(p=>({x:p.x+dx,y:p.y+dy})));}
  x+=r.width+260;rowHeight=Math.max(rowHeight,r.height);
 }
 return {positions,routes};
}
