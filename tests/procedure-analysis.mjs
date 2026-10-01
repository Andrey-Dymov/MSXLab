import assert from 'node:assert/strict';import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});try{
 const {procedureAnalysisInput,applyProcedureAnalysis,validateProcedureResult,AnalysisResultError}=await server.ssrLoadModule('/src/backend/procedure-analysis.ts');
 const {generalCallGraph}=await server.ssrLoadModule('/src/backend/generalCallGraph.ts');const {graphPriorities}=await server.ssrLoadModule('/src/backend/modules.ts');
 const cpu=Array(65536).fill(0);[0x3e,0x41,0xc9].forEach((b,i)=>cpu[0x8000+i]=b);const snapshot={cpu,pages:[],memorySlots:{columns:[]}},label=(address,type,name)=>({id:name,address,end:address,space:'cpu',type,name,comment:'Исходный комментарий'});
 const existing=[label(0x8000,'COMMENT','OLD_COMMENT'),label(0x8002,'LABEL','EXISTING_RETURN')],input=procedureAnalysisInput(0x8000,existing,snapshot);
 assert.equal(input.end,0x8002);assert.ok(input.context.includes('OLD_COMMENT'));
 const suggestion=(address,end,type,name)=>({address,end,type,name,role:'symbol',extentUnknown:false,comment:'Описание'}),result={text:'Загружает символ A.',title:'Загрузка символа',suggestions:[suggestion(0x8000,0x8000,'LABEL','LOAD_A_CHAR'),suggestion(0x8002,0x8002,'LABEL','DUPLICATE_RETURN'),suggestion(0x9000,0x9000,'PROC','OUTSIDE_RANGE'),suggestion(0x8001,0x8001,'LABEL','OPERAND_BYTE')]};
 const saved=applyProcedureAnalysis(existing,input,result,snapshot);assert.equal(saved.length,2);const root=saved.find(l=>l.address===0x8000);assert.equal(root.type,'PROC');assert.equal(root.end,0x8002);assert.equal(root.id,'OLD_COMMENT');assert.equal(saved.find(l=>l.address===0x8002).name,'EXISTING_RETURN');
 assert.throws(()=>applyProcedureAnalysis([...existing,label(0x8000,'PROC','USER_CREATED')],input,result,snapshot),/уже появилась/);assert.throws(()=>applyProcedureAnalysis(existing,input,{text:'Описание',suggestions:[]},snapshot),/не предложил метку входа/);const conflictLabels=[...existing,label(0x8100,'LABEL','load_a_char'),label(0x8200,'LABEL','LOAD_A_CHAR_8000')];
 const collision=applyProcedureAnalysis(conflictLabels,input,result,snapshot);
 assert.equal(collision.find(l=>l.address===0x8000).name,'LOAD_A_CHAR_8000_2');assert.equal(collision.find(l=>l.address===0x8100).name,'load_a_char');
 const lower={...result,suggestions:[suggestion(0x8000,0x8002,'PROC','_load_a')]};
 assert.equal(applyProcedureAnalysis(existing,input,lower,snapshot).find(l=>l.address===0x8000).name,'_LOAD_A');
 for(const [code,bad] of [
  ['missing_entry_label',{...result,suggestions:[suggestion(0x8000,0x8002,'DATA DB','LOAD_A')]}],
  ['invalid_name',{...result,suggestions:[suggestion(0x8000,0x8002,'PROC','bad name')]}],
  ['invalid_range',{...result,suggestions:[suggestion(0x8000,0x8003,'PROC','LOAD_A')]}],
  ['empty_analysis',{...result,text:' '}]
 ])assert.throws(()=>validateProcedureResult(input,bad),e=>e instanceof AnalysisResultError&&e.code===code&&e.recoverable&&e.details.address===0x8000);
 const repeatedInternal={...result,suggestions:[suggestion(0x8000,0x8002,'PROC','LOAD_A_CHAR'),suggestion(0x8002,0x8002,'LABEL','load_a_char')]};
 const internal=applyProcedureAnalysis([],procedureAnalysisInput(0x8000,[],snapshot),repeatedInternal,snapshot);
 assert.equal(internal.find(l=>l.address===0x8002).name,'LOAD_A_CHAR_8002');
 const maxName='A'.repeat(64);
 const truncated=applyProcedureAnalysis([label(0x8100,'LABEL',maxName)],procedureAnalysisInput(0x8000,[],snapshot),{...result,suggestions:[suggestion(0x8000,0x8002,'PROC',maxName)]},snapshot).find(l=>l.address===0x8000).name;
 assert.equal(truncated.length,64);assert(truncated.endsWith('_8000'));
 // A captured unresolved procedure is an update target, rather than a conflicting new label.
 [0xcd,0x00,0x80,0xc9].forEach((b,i)=>cpu[0x8100+i]=b);
 const generic={...label(0x8000,'PROC','PROC_8000'),end:0x8002,moduleId:'module-parser'},caller={...label(0x8100,'PROC','CALLER'),end:0x8103};
 const provisional=[generic,caller],captured=procedureAnalysisInput(0x8000,provisional,snapshot);
 const candidates=labels=>{const graph=generalCallGraph(snapshot,labels);return graphPriorities(graph).map(p=>graph.nodes[p.id].address);};
 assert(candidates(provisional).includes(0x8000),'Generated procedure remains a priority before analysis');
 const resolved=applyProcedureAnalysis(provisional,captured,result,snapshot),updated=resolved.find(l=>l.address===0x8000);
 assert.equal(updated.id,generic.id);assert.equal(updated.moduleId,generic.moduleId);assert.ok(updated.aiAnalyzedAt);assert.equal(updated.description,result.text);assert(!candidates(resolved).includes(0x8000),'Saved analysis removes the existing unresolved procedure from priority candidates');
 const genericResult={...result,suggestions:[suggestion(0x8000,0x8002,'PROC','PROC_8000')]};
 const resolvedGeneric=applyProcedureAnalysis(provisional,captured,genericResult,snapshot);assert(!candidates(resolvedGeneric).includes(0x8000),'Completed analysis resolves even a generated result name');
 assert.throws(()=>applyProcedureAnalysis(provisional.map(l=>l.id===generic.id?{...l,title:'Изменено пользователем'}:l),captured,result,snapshot),/уже появилась/,'Changed root must not be overwritten');
 assert.throws(()=>applyProcedureAnalysis([...provisional.filter(l=>l.id!==generic.id),{...generic,id:'NEW_ROOT'}],captured,result,snapshot),/уже появилась/,'Replacement root must not be overwritten');
 assert.throws(()=>applyProcedureAnalysis(resolved,procedureAnalysisInput(0x8000,resolved,snapshot),result,snapshot),/уже появилась/,'Documented root remains protected');
 console.log('PASS procedure boundaries, full extent, duplicate suppression, operand/outside exclusion and current annotation protection');
}finally{await server.close();}
