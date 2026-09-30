import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {uniqueProposals}=await server.ssrLoadModule('/src/backend/ai-proposals.ts');
 const item=(address,type)=>({address,end:address+2,type,name:type+address,role:'symbol',comment:'',explanation:'',extentUnknown:false});
 const items=[item(0x8774,'COMMENT'),item(0x8774,'AREA'),item(0x8774,'PROC'),item(0x8777,'COMMENT')];
 assert.deepEqual(uniqueProposals(items,[]).map(x=>x.type),['PROC','COMMENT']);
 assert.deepEqual(uniqueProposals([...items].reverse(),[]).map(x=>x.type),['PROC','COMMENT']);
 assert.equal(uniqueProposals(items,[{...item(0x8774,'LABEL'),space:'cpu'}]).length,1);
 assert.equal(uniqueProposals(items,[{...item(0x8774,'COMMENT'),space:'cpu',aiRole:'summary'}]).length,2);
 console.log('PASS proposal priorities and existing-label protection');
}finally{await server.close();}
