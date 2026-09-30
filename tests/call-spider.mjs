import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {callSpider}=await server.ssrLoadModule('/src/backend/callSpider.ts');
 const memory=Array(65536).fill(0),put=(a,bytes)=>bytes.forEach((b,i)=>memory[a+i]=b);
 put(0x1000,[0xcd,0,0x11,0xc9]);put(0x1100,[0xcd,0,0x20,0xcc,0,0x20,0xc9]);
 put(0x2000,[0xcd,0,0x30,0xcd,0,0x31,0xc9]);put(0x3000,[0xcd,0,0x40,0xc9]);put(0x3100,[0xc9]);put(0x4000,[0xcd,0,0x50,0xc9]);put(0x5000,[0xc9]);
 put(0x1210,[0xcd,0,0x20]);put(0x1400,[0x21,0xcd,0,0x20,0]);put(0x1500,[0xcd,0,0x20]);
 const label=(a,end,type='PROC')=>({id:String(a),name:'PROC_'+a.toString(16),type,space:'cpu',address:a,end,comment:'',title:'Тестовая процедура',description:'Описание'});
 const labels=[label(0x1000,0x1003),label(0x1100,0x1106),label(0x2000,0x2006),label(0x3000,0x3003),label(0x3100,0x3100),label(0x4000,0x4003),label(0x5000,0x5000),label(0x1400,0x1404),label(0x1500,0x1502,'DATA DB')];
 const graph=callSpider(memory,labels,0x2003);assert.equal(graph.root.address,0x2000);
 assert.deepEqual(graph.nodes.filter(n=>n.layer===1).map(n=>n.address),[0x3000,0x3100]);assert.deepEqual(graph.nodes.filter(n=>n.layer===2).map(n=>n.address),[0x4000]);assert(!graph.nodes.some(n=>n.address===0x5000));
 assert(graph.nodes.some(n=>n.layer===-1&&n.address===0x1100));assert(graph.nodes.some(n=>n.layer===-2&&n.address===0x1000));assert(graph.nodes.some(n=>n.layer===-1&&n.address===0x1210&&n.siteOnly));
 assert(!graph.nodes.some(n=>n.address===0x1400||n.address===0x1500));assert.equal(graph.edges.find(e=>e.from==='-1:4352:false'&&e.to===graph.root.id).sites.length,2);
 put(0x3000,[0xcd,0,0x20,0xc9]);const cycle=callSpider(memory,labels,0x2000);assert(cycle.nodes.some(n=>n.address===0x2000&&n.layer===2));assert(cycle.nodes.every(n=>Math.abs(n.layer)<=2));
 assert(callSpider(memory,labels,0x2000,undefined,1).omitted>0);
 put(0x3000,[0xc9,0xcd,0,0x50]);const dead=callSpider(memory,labels,0x3000);assert(!dead.nodes.some(n=>n.layer===1&&n.address===0x5000));
 const rstMemory=Array(256).fill(0);rstMemory[0x10]=0xef;rstMemory[0x28]=0xc9;assert(callSpider(rstMemory,[label(0x10,0x10),label(0x28,0x28)],0x28).nodes.some(n=>n.address===0x10&&n.layer===-1));
 console.log('PASS two levels each direction, conditional CALL and RST, caller sites, containing procedure, candidate marking, data and operand exclusion, recursion and limits');
}finally{await server.close();}
