import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {layeredCallGraph,graphEdgeKey}=await server.ssrLoadModule('/src/backend/layeredCallGraph.ts');
 const {demoCallGraph,demoGroups,demoGroupBounds}=await server.ssrLoadModule('/src/backend/demoCallGraph.ts');
 for(const preset of ['modules','dense','tree']){
  const {nodes,edges}=demoCallGraph(preset),before=JSON.stringify({nodes,edges});
  const result=layeredCallGraph(nodes,edges,demoGroups),positions=result.positions;
  assert.deepEqual(layeredCallGraph(nodes,edges,demoGroups),result);
  assert.equal(JSON.stringify({nodes,edges}),before);
  for(const a of nodes)for(const b of nodes)if(a.id<b.id)assert(Math.abs(positions[a.id].x-positions[b.id].x)>=240||Math.abs(positions[a.id].y-positions[b.id].y)>=42,'No overlapping cards');
  for(const e of edges.filter(e=>nodes[e.from].group===nodes[e.to].group)){
   const route=result.routes.get(graphEdgeKey(e));assert(route?.length>=2);assert(route.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
   const first=route[0],last=route.at(-1),a=positions[e.from],b=positions[e.to];
   assert(Math.abs(first.x-a.x)<=120.01&&Math.abs(first.y-a.y)<=21.01);
   assert(Math.abs(last.x-b.x)<=120.01&&Math.abs(last.y-b.y)<=21.01);
  }
  const bounds=demoGroupBounds(nodes,positions);for(const a of bounds)for(const b of bounds)if(a.group<b.group)assert(a.x+a.width+200<=b.x||b.x+b.width+200<=a.x||a.y+a.height+200<=b.y||b.y+b.height+200<=a.y);
 }
 const nodes=Array.from({length:4},(_,id)=>({id,group:0,name:String(id),title:'',address:id,named:true}));
 const edges=[{from:0,to:1,command:'CALL',kind:'call'},{from:1,to:2,command:'CALL',kind:'call'},{from:0,to:1,command:'JP,Z',kind:'jp'}];
 const result=layeredCallGraph(nodes,edges,['Chain']);assert(result.positions[0].x<result.positions[1].x&&result.positions[1].x<result.positions[2].x);assert.equal(result.routes.size,3);
 assert.deepEqual(layeredCallGraph([],[],[]).positions,[]);
 console.log('PASS layered layout: chains, cycles, disconnected nodes, parallel edges, routed endpoints, separated groups, deterministic and immutable');
}finally{await server.close();}
