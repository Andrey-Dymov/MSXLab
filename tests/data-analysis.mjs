import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {createServer} from 'vite';
const {parse,analyze}=createRequire(import.meta.url)('../electron/data-analysis.cjs');
const server=await createServer({server:{middlewareMode:true}});try{
 const {dataContext}=await server.ssrLoadModule('/src/backend/data-context.ts');
 const memory=Array(65536).fill(0),put=(a,b)=>b.forEach((v,i)=>memory[a+i]=v),label=(address,end,type,name)=>({id:name,address,end,type,name,space:'cpu',comment:'Описание'});
 put(0x1000,[0x21,0,0x80,0xc9]);put(0x2010,[0x2a,0,0x80,0xc9]);
 const labels=[label(0x1000,0x1003,'PROC','READ_TABLE'),label(0x2000,0x2013,'PROC','PROC_2000'),label(0x8020,0x8030,'PROC','NEXT_CODE')];
 const context=dataContext(memory,0x8000,labels);assert.equal(context.length,32);assert.equal(context.end,0x801f);assert.equal(context.references.length,2);assert.equal(context.references[0].function.name,'READ_TABLE');assert.equal(context.references[1].code.length,17);assert.equal(context.references[1].code.at(-1).address,'$2010');assert.equal(context.references[1].candidate,false);
 assert.equal(dataContext(memory,0x8000,[]).length,512);assert.equal(dataContext(memory,0xffff,[]).length,1);
 assert.equal(dataContext(memory,0x8000,[label(0x8000,0x8005,'DATA DB','EXISTING')]).length,6);
 for(let i=0;i<10;i++){put(0x3000+i*4,[0x21,0,0x80,0xc9]);labels.push(label(0x3000+i*4,0x3003+i*4,'PROC','READER_'+i));}assert.equal(dataContext(memory,0x8000,labels).references.length,5);
 const result={type:'DATA DW',name:'VALUE_TABLE',length:32,title:'Таблица исходных значений',description:'Слова значений',analysis:'Ссылки читают слова'};assert.equal(parse(JSON.stringify(result),32).blocks[0].length,32);assert.throws(()=>parse(JSON.stringify({...result,length:33}),32));assert.throws(()=>parse(JSON.stringify({...result,type:'PROC'}),32));
 assert.equal(parse(JSON.stringify({...result,name:' _value_table '}),32).blocks[0].name,'_VALUE_TABLE');
 assert.equal(parse('Результат:\n```json\n'+JSON.stringify({blocks:[{...result,offset:0}]})+'\n```',32).blocks[0].name,'VALUE_TABLE');
 assert.equal(parse(JSON.stringify([{...result,offset:0}]),32).blocks.length,1);assert.throws(()=>parse('null',32));assert.throws(()=>parse('{"blocks":[',32));assert.throws(()=>parse('{"blocks":['+JSON.stringify({...result,offset:0}),32));
 let calls=0;const corrected=await analyze(async messages=>{calls++;if(calls===1)return {text:'invalid JSON'};assert.match(messages.at(-1).content,/полный JSON/);return {text:JSON.stringify(result)};},[{role:'user',content:'fixture'}],32);assert.equal(corrected.blocks.length,1);assert.equal(calls,2);
 calls=0;await assert.rejects(()=>analyze(async()=>{calls++;return {text:'invalid'};},[],32),/Повторить|повторить/);assert.equal(calls,2);
 const mixed={blocks:[{...result,offset:0,length:10,format:'hex16le'},{...result,offset:10,length:12,type:'DATA MSG',format:'ascii',name:'TEXT_STRINGS'},{...result,offset:22,length:2,type:'DATA DW',format:'bcd16le',name:'BCD_COUNTER'}]};assert.equal(parse(JSON.stringify(mixed),32).blocks.length,3);assert.throws(()=>parse(JSON.stringify({blocks:[mixed.blocks[0],{...mixed.blocks[1],offset:5}]}),32));assert.throws(()=>parse(JSON.stringify({blocks:[{...mixed.blocks[0],format:'bcd64le'}]}),32));
 const {applyDataLabels}=await server.ssrLoadModule('/src/backend/data-labels.ts'),{labelView}=await server.ssrLoadModule('/src/backend/labelView.ts');const proposals=parse(JSON.stringify(mixed),32).blocks.map(b=>({...b,address:0x8000+b.offset,end:0x8000+b.offset+b.length-1,dataFormat:b.format,comment:b.description}));const saved=applyDataLabels([],proposals);assert.equal(saved.length,3);assert.equal(labelView(saved[2]).preferences.format,'bcd16le');assert.equal(labelView(saved[2]).preferences.blockEnd,0x8017);assert.equal(labelView(saved[1]).kind,'text');
 const existing=label(0x7000,0x7001,'DATA DW','value_table');
 const occupied=applyDataLabels([existing,label(0x7002,0x7003,'DATA DW','VALUE_TABLE_8000')],[proposals[0]]);
 assert.deepEqual(occupied.find(l=>l.id===existing.id),existing,'Existing annotation must survive an occupied name');
 assert.equal(occupied.find(l=>l.address===0x8000).name,'VALUE_TABLE_8000_2');
 console.log('PASS data limits, next code and typed data boundaries, 5 references, named procedures, 16 previous lines for unnamed procedures, model range/type validation');
}finally{await server.close();}
