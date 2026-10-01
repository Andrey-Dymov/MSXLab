import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});try{
 const {generalCallGraph}=await server.ssrLoadModule('/src/backend/generalCallGraph.ts');
 const {groupedGraphLayout,demoIncomingCounts,demoGroupBounds}=await server.ssrLoadModule('/src/backend/demoCallGraph.ts');
 const cpu=Array(65536).fill(0),put=(a,bytes)=>bytes.forEach((v,i)=>cpu[a+i]=v);
 put(0x8000,[0xcd,0,0x80,0xcd,0,0x81,0xc2,0,0x81,0x20,3,0xcd,0x20,0x81,0xc9]);put(0x8100,[0xcd,0,0x82,0xc9]);put(0x8120,[0xc9]);put(0x8200,[0xcd,0x30,0x82,0xc9]);put(0x8230,[0xc9]);put(0x8300,[0xc9]);put(0x8400,[0xcd,0,0x83]);
 const proc=(address,end,name)=>({id:name,name,address,end,type:'PROC',space:'cpu',title:name,comment:'',memoryScope:{primary:3,secondary:0,bank:1}});
 const labels=[proc(0x8000,0x800e,'ROOT'),proc(0x8100,0x8103,'CHILD'),proc(0x8300,0x8300,'ISOLATED'),{...proc(0x8400,0x8402,'DATA'),type:'DATA DB'},{...proc(0x8000,0x800e,'OTHER_BANK'),memoryScope:{primary:3,secondary:0,bank:0}}];
 const snapshot={cpu,pages:[{start:0x8000,end:0xbfff,format:'RAM'}],memorySlots:{columns:[{primary:3,secondary:0,activePages:[2],bankCount:4,banks:[0,0,1,0],format:'RAM',kind:'ram'}]}};
 const before=JSON.stringify({snapshot,labels}),graph=generalCallGraph(snapshot,labels);
 assert.deepEqual(graph.nodes.map(n=>n.address),[0x8000,0x8100,0x8120,0x8200,0x8230,0x8300]);assert.equal(graph.edges.length,5);assert(!graph.nodes.some(n=>n.name==='OTHER_BANK'));assert(graph.nodes.some(n=>n.name==='ISOLATED'));assert(graph.edges.every(e=>e.from!==e.to));assert.deepEqual(graph.edges.filter(e=>e.from===0&&e.to===1).map(e=>e.command).sort(),['CALL','JP,NZ']);assert(graph.nodes.filter(n=>!n.named).length===3);assert(!graph.nodes.some(n=>n.address===0x8400));assert.equal(JSON.stringify({snapshot,labels}),before);
 const counts=demoIncomingCounts(graph.nodes,graph.edges);assert.equal(counts[1],1,'CALL and JP from one caller count once');
 const positions=groupedGraphLayout(graph.nodes,graph.edges,graph.groupNames);assert(positions.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));assert.equal(demoGroupBounds(graph.nodes,positions,graph.groupNames).reduce((a,g)=>a+g.count,0),6);assert.deepEqual(generalCallGraph(snapshot,labels),graph);
 const partial={...proc(0x8100,0x8100,'SELECTED_OPERATION_HANDLER'),description:'Сохраняет стек и вызывает системную службу.',extentUnknown:true};
 const partialLabels=labels.map(l=>l.address===0x8100?partial:l),partialGraph=generalCallGraph(snapshot,partialLabels),partialNode=partialGraph.nodes.find(n=>n.address===0x8100);
 const {graphPriorities}=await server.ssrLoadModule('/src/backend/modules.ts');
 assert.equal(partialNode.documented,true,'Named and explained procedure is recognized even if its exit is unknown');
 assert(!graphPriorities(partialGraph).some(p=>p.id===partialNode.id),'Recognized procedure leaves yellow candidates');
 assert(partialGraph.edges.some(e=>e.from===partialNode.id&&partialGraph.nodes[e.to].address===0x8200),'Unknown extent must still use control-flow discovery');
 assert.equal(partial.extentUnknown,true);assert.equal(partial.end,0x8100,'Recognition must not fabricate an end address');
 console.log('PASS full project graph: scoped procedures, isolated nodes, recursive/internal suppression, reachable unknown targets, typed data exclusion, CALL/JP conditions, distinct incoming callers and deterministic groups');
}finally{await server.close();}
