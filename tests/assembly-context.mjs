import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {assemblyContext}=await server.ssrLoadModule('/src/backend/assembly-context.ts');
 const rows=[{address:0x8700,size:3,bytes:[33,0,0],kind:'code',text:'LD HL,0000',labels:[]}];
 const label=(id,start,end,type)=>({id,name:id,address:start,end,space:'cpu',type,comment:'описание '+id});
 const labels=[label('enclosing',0x8600,0x8800,'PROC'),label('inside',0x8701,0x8701,'LABEL'),label('action',0x8700,0x8702,'COMMENT'),label('outside',0x9000,0x9002,'DATA')];
 const text=assemblyContext(rows,labels);
 for(const name of ['enclosing','inside','action'])assert.ok(text.includes('"name":"'+name+'"'));
 assert.ok(!text.includes('"name":"outside"'));assert.ok(text.includes('"type":"PROC"'));
 assert.equal(text.split('"name":"enclosing"').length,2);
 assert.ok(text.includes('описание action'));
 console.log('PASS existing annotations, enclosing ranges, instruction interiors and no duplicates');
}finally{await server.close();}
