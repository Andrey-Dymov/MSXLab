import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});try{
 const {labelModule,applyGraphModules,seedProjectModules}=await server.ssrLoadModule('/src/backend/modules.ts');
 const {generalCallGraph}=await server.ssrLoadModule('/src/backend/generalCallGraph.ts');
 const modules=[{id:'a',name:'A',description:'',color:'#70a7cf'},{id:'b',name:'B',description:'',color:'#ac8dd1'}];
 const make=(id,address,end,type='PROC',moduleId)=>({id,name:id,address,end,type,moduleId,space:'cpu',comment:'Description',title:id});
 const area=make('area',0x8000,0x8fff,'AREA','a'),otherBank={...area,id:'bank',moduleId:'b',memoryScope:{primary:3,secondary:0,bank:1}},label=make('x',0x8100,0x8110);
 assert.equal(labelModule(label,[area,otherBank],modules)?.id,'a');assert.equal(labelModule({...label,moduleId:'b'},[area],modules)?.id,'b');assert.equal(labelModule({...label,memoryScope:{primary:3,secondary:0,bank:1}},[area,otherBank],modules)?.id,'b');assert.equal(labelModule({...label,space:'rom'},[area],modules),undefined);
 const nodes=[0,1,2,3].map(id=>({id,address:id,name:String(id),title:'',named:id<2,group:0,section:'program',moduleId:id===0?'a':id===1?'b':undefined})),edges=[{from:0,to:2,command:'CALL',kind:'call'},{from:0,to:3,command:'CALL',kind:'call'},{from:1,to:3,command:'CALL',kind:'call'}],graph={nodes,edges,groupNames:['Auto']};
 const before=JSON.stringify(graph),assigned=applyGraphModules(graph,modules);assert.equal(assigned.nodes[2].moduleId,'a');assert.equal(assigned.nodes[2].moduleInferred,true);assert.equal(assigned.nodes[3].moduleId,undefined,'Ambiguous targets remain unassigned');assert.equal(JSON.stringify(graph),before);assert.equal(assigned.nodes[0].moduleInferred,undefined);
 const cpu=Array(65536).fill(0);cpu.splice(0x8000,7,0x21,0,0x90,0xcd,0,0x81,0xc9);cpu[0x8100]=0xc9;
 const snapshot={cpu,pages:[{start:0,end:65535,format:'RAM'}]},labels=[make('ROOT',0x8000,0x8006),make('CHILD',0x8100,0x8100),make('COMMENT',0x8000,0x8002,'COMMENT'),make('TABLE',0x9000,0x9003,'DATA DW'),make('UNREFERENCED',0x9100,0x9101,'DATA DB')];
 const seeded=seedProjectModules(labels,snapshot,generalCallGraph(snapshot,labels));assert(seeded.labels.every(l=>seeded.modules.some(m=>m.id===l.moduleId)));assert.equal(seeded.labels[0].moduleId,seeded.labels[2].moduleId);assert.equal(seeded.labels[0].moduleId,seeded.labels[3].moduleId);assert(seeded.labels[4].moduleId.startsWith('module-shared-'));
 assert.deepEqual(seedProjectModules(seeded.labels,snapshot,generalCallGraph(snapshot,seeded.labels,seeded.modules),seeded.modules),seeded,'Idempotent seeding preserves stable IDs and memberships');
 assert(generalCallGraph(snapshot,seeded.labels,seeded.modules).nodes.every(n=>n.moduleId));
 console.log('PASS modules: scope-aware inheritance, explicit overrides, ambiguous unknowns, stable links, procedure comments, referenced data and idempotent seeding');
}finally{await server.close();}
