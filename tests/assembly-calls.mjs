import {createServer} from 'vite';import assert from 'node:assert/strict';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {assemblyCallContext}=await server.ssrLoadModule('/src/backend/assembly-calls.ts');
 const memory=Array(65536).fill(0);
 for(const [a,target] of [[0x8000,0x8100],[0x8100,0x8200],[0x8200,0x8300],[0x8300,0x8400]])memory.splice(a,4,0xcd,target&255,target>>8,0xc9);
 const labels=[0x8000,0x8100,0x8200,0x8300,0x8400].map(a=>({id:String(a),name:'P'+a.toString(16),type:'PROC',address:a,end:a+3,space:'cpu',comment:'Назначение '+a}));
 const row={address:0x8200,size:3,bytes:[0xcd,0,0x83],text:'CALL 8300',kind:'code',call:true,target:0x8300,labels:[]};
 const text=assemblyCallContext([row],labels,{cpu:memory,pages:[]});
 assert.ok(text.includes('$8000 P8000'));assert.ok(text.includes('$8100 P8100'));assert.ok(text.includes('$8300 P8300'));assert.ok(text.includes('$8400 P8400'));
 assert.ok(!text.includes('CALL 8300'));console.log('PASS two-level incoming/outgoing addresses and label context without code');
}finally{await server.close();}
