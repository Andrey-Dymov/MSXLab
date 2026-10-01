import type {GeneralGraph} from './generalCallGraph';

/** Dependencies first: leaf blocks have level 0, their callers have higher levels.
 * Known blocks participate so that recognition can follow a dependency through them.
 * Recursive/cyclic blocks form one level; external module edges do not constrain it.
 */
export function moduleDependencyLevels(graph:GeneralGraph,group:number):Map<number,number>{
 const members=graph.nodes.filter(node=>node.group===group),ids=new Set(members.map(node=>node.id));
 const dependencies=new Map(members.map(node=>[node.id,new Set<number>()]));
 for(const edge of graph.edges)if(ids.has(edge.from)&&ids.has(edge.to))dependencies.get(edge.from)!.add(edge.to);

 // Tarjan's strongly connected components keep recursion from making the plan cyclic.
 let nextIndex=0;
 const index=new Map<number,number>(),low=new Map<number,number>(),stack:number[]=[],onStack=new Set<number>();
 const component=new Map<number,number>(),components:number[][]=[];
 const visit=(id:number)=>{
  index.set(id,nextIndex);low.set(id,nextIndex++);stack.push(id);onStack.add(id);
  for(const dependency of dependencies.get(id)!){
   if(!index.has(dependency)){visit(dependency);low.set(id,Math.min(low.get(id)!,low.get(dependency)!));}
   else if(onStack.has(dependency))low.set(id,Math.min(low.get(id)!,index.get(dependency)!));
  }
  if(low.get(id)!==index.get(id))return;
  const members:number[]=[];let member:number;
  do{member=stack.pop()!;onStack.delete(member);component.set(member,components.length);members.push(member);}while(member!==id);
  components.push(members);
 };
 for(const node of members)if(!index.has(node.id))visit(node.id);

 const downstream=components.map(()=>new Set<number>()),callers=components.map(()=>new Set<number>());
 for(const [id,targets] of dependencies)for(const target of targets){
  const sourceComponent=component.get(id)!,targetComponent=component.get(target)!;
  if(sourceComponent===targetComponent)continue;
  downstream[sourceComponent].add(targetComponent);callers[targetComponent].add(sourceComponent);
 }
 const remaining=downstream.map(targets=>targets.size),levels=components.map(()=>0),ready:number[]=[];
 remaining.forEach((count,id)=>{if(!count)ready.push(id);});
 for(let cursor=0;cursor<ready.length;cursor++){
  const id=ready[cursor];
  for(const caller of callers[id]){
   levels[caller]=Math.max(levels[caller],levels[id]+1);
   if(--remaining[caller]===0)ready.push(caller);
  }
 }
 return new Map(members.map(node=>[node.id,levels[component.get(node.id)!]]));
}
