import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});try{
 const {procedureAnalysisInput,applyProcedureAnalysis}=await server.ssrLoadModule('/src/backend/procedure-analysis.ts');
 const cpu=Array(65536).fill(0);[0x3e,0x41,0xc9].forEach((b,i)=>cpu[0x8000+i]=b);const snapshot={cpu,pages:[],memorySlots:{columns:[]}},label=(address,type,name)=>({id:name,address,end:address,space:'cpu',type,name,comment:'Исходный комментарий'});
 const existing=[label(0x8000,'COMMENT','OLD_COMMENT'),label(0x8002,'LABEL','EXISTING_RETURN')],input=procedureAnalysisInput(0x8000,existing,snapshot);
 assert.equal(input.end,0x8002);assert.ok(input.context.includes('OLD_COMMENT'));
 const suggestion=(address,end,type,name)=>({address,end,type,name,role:'symbol',extentUnknown:false,comment:'Описание'}),result={text:'Загружает символ A.',title:'Загрузка символа',suggestions:[suggestion(0x8000,0x8000,'LABEL','LOAD_A_CHAR'),suggestion(0x8002,0x8002,'LABEL','DUPLICATE_RETURN'),suggestion(0x9000,0x9000,'PROC','OUTSIDE_RANGE'),suggestion(0x8001,0x8001,'LABEL','OPERAND_BYTE')]};
 const saved=applyProcedureAnalysis(existing,input,result,snapshot);assert.equal(saved.length,2);const root=saved.find(l=>l.address===0x8000);assert.equal(root.type,'PROC');assert.equal(root.end,0x8002);assert.equal(root.id,'OLD_COMMENT');assert.equal(saved.find(l=>l.address===0x8002).name,'EXISTING_RETURN');
 assert.throws(()=>applyProcedureAnalysis([...existing,label(0x8000,'PROC','USER_CREATED')],input,result,snapshot),/уже появилась/);assert.throws(()=>applyProcedureAnalysis(existing,input,{text:'Описание',suggestions:[]},snapshot),/не предложил имя/);assert.throws(()=>applyProcedureAnalysis([...existing,label(0x8100,'LABEL','LOAD_A_CHAR')],input,result,snapshot),/уже используется/);
 console.log('PASS procedure boundaries, full extent, duplicate suppression, operand/outside exclusion and current annotation protection');
}finally{await server.close();}
