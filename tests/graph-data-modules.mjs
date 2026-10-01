import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});try{
 const {generalCallGraph}=await server.ssrLoadModule('/src/backend/generalCallGraph.ts');
 const {saveGraphModule,graphPriorities,labelModule}=await server.ssrLoadModule('/src/backend/modules.ts');
 const {layeredCallGraph}=await server.ssrLoadModule('/src/backend/layeredCallGraph.ts');
 const {decode}=await server.ssrLoadModule('/src/backend/disassemble.ts');const {graphDataReferences}=await server.ssrLoadModule('/src/backend/graphDataReferences.ts');
 const cpu=Array(65536).fill(0),put=(a,bytes)=>bytes.forEach((b,i)=>cpu[a+i]=b);
 put(0x8000,[0x21,0,0x90,0x7e,0x77,0x34,0xcd,0,0x82,0xc9]);put(0x8100,[0x3a,0,0xb0,0x32,0,0xb0,0xc9]);put(0x8200,[0xc9]);
 const proc=(id,address,end)=>({id,name:id,address,end,type:'PROC',space:'cpu',title:id,comment:'Description'});
 const labels=[proc('ROOT',0x8000,0x8009),proc('SECOND',0x8100,0x8106),{id:'data',name:'CHARACTERS',address:0x9000,end:0x901f,type:'DATA DB',space:'cpu',title:'Знаки',comment:'Графика символов'}];
 const snapshot={cpu,pages:[{start:0,end:65535,format:'RAM'}]};
 const before=JSON.stringify({labels,snapshot}),graph=generalCallGraph(snapshot,labels);
 const data=graph.nodes.find(n=>n.address===0x9000),unknown=graph.nodes.find(n=>n.address===0xb000);
 assert.equal(data.kind,'data');assert.equal(data.end,0x901f);assert.equal(unknown.kind,'data');assert.equal(unknown.documented,false);
 assert.deepEqual(new Set(graph.edges.filter(e=>e.to===data.id).map(e=>e.kind)),new Set(['address','read','write']));
 assert.equal(graph.edges.find(e=>e.to===data.id&&e.kind==='read').sites.length,2);
 const top=graphPriorities(graph);assert(top.some(p=>p.id===unknown.id&&p.count===2));assert(!top.some(p=>p.id===data.id));
 const drawing=layeredCallGraph(graph.nodes,graph.edges,graph.groupNames);for(const node of graph.nodes.filter(n=>n.kind==='data'))for(const code of graph.nodes.filter(n=>n.group===node.group&&n.kind!=='data'))assert(drawing.positions[node.id].y>drawing.positions[code.id].y);
 const target=graph.nodes.find(n=>n.address===0x8200),module={id:'saved',name:'Новый модуль',description:'',color:'#d4ab68'};
 const saved=saveGraphModule(graph,target.group,labels,[],module);assert(saved.modules[0].anchors.some(a=>a.address===0x8200));assert.equal(saved.labels.length,labels.length,'Saving module does not fabricate labels');
 const reread=generalCallGraph(snapshot,saved.labels,JSON.parse(JSON.stringify(saved.modules)));assert.equal(reread.nodes.find(n=>n.address===0x8200).moduleId,'saved');assert.equal(reread.nodes.find(n=>n.address===0x8200).moduleInferred,undefined);
 assert.equal(labelModule(proc('DESCRIBED',0x8200,0x8200),[],saved.modules).id,'saved');
 const described=[...labels,proc('NEW_DATA',0xb000,0xb000)];described.at(-1).type='DATA DB';const updated=generalCallGraph(snapshot,described);assert(!graphPriorities(updated).some(p=>updated.nodes[p.id].address===0xb000));
 assert.equal(JSON.stringify({labels,snapshot}),before);
 const pointers={HL:0x9000};assert.equal(graphDataReferences(decode([0x7e],0),pointers)[0].access,'read');graphDataReferences(decode([0xcd,0,0x82],0),pointers);assert.deepEqual(graphDataReferences(decode([0x7e],0),pointers),[],'Call invalidates unproved register pointers');
 const ptr={HL:0x9000};graphDataReferences(decode([0x24],0),ptr);assert.deepEqual(ptr,{},'Changing H invalidates HL');
 const fake={groupNames:['X'],nodes:Array.from({length:15},(_,id)=>({id,address:id,group:0,name:'',title:'',named:false,documented:false})),edges:Array.from({length:14},(_,i)=>({from:0,to:i+1,kind:'call',command:'CALL',sites:[i,i+100]}))};assert.equal(graphPriorities(fake).length,10);const next={...fake,nodes:fake.nodes.map(n=>n.id===1?{...n,documented:true}:n)};assert(!graphPriorities(next).some(p=>p.id===1));assert(graphPriorities(next).some(p=>p.id===11),'Next eligible node takes the freed top-10 position');
 console.log('PASS data cards/read/write/address, static pointer invalidation, bottom placement, save/reload module anchors, label adoption, top-10 replacement and immutability');
}finally{await server.close();}
