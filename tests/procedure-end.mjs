import {createServer} from 'vite';import assert from 'node:assert/strict';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {findProcedureEnd}=await server.ssrLoadModule('/src/backend/procedure-end.ts');
 const run=bytes=>{const m=Array(65536).fill(0);m.splice(0x8000,bytes.length,...bytes);return findProcedureEnd(m,0x8000,[]);};
 assert.equal(run([0xcd,0,0x90,0xc9]).end,0x8003);
 assert.equal(run([0xc8,0x3e,0x41,0xc9]).end,0x8003);
 assert.equal(run([0x20,2,0xc9,0,0x3e,0x42,0xc9]).end,0x8006);
 assert.equal(run([0xc3,0,0x90]).end,0x8002);
 assert.equal(run([0xe9]).end,0x8000);
 assert.equal(run([0x18,0xfe]),null);
 console.log('PASS procedure exits, conditional returns, branches, calls and loops');
}finally{await server.close();}
