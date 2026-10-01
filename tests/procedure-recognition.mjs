import assert from 'node:assert/strict';
import {createServer} from 'vite';
const logged=[];globalThis.window={desktop:{logAiError:async entry=>{logged.push(entry);return true;}}};
const server=await createServer({server:{middlewareMode:true}});
try{
 const {requestProcedureRecognition}=await server.ssrLoadModule('/src/state/procedureRecognition.ts');
 const {procedureAnalysisInput}=await server.ssrLoadModule('/src/backend/procedure-analysis.ts');
 const cpu=Array(65536).fill(0);cpu[0x8000]=0xc9;
 const input=procedureAnalysisInput(0x8000,[],{cpu,pages:[],memorySlots:{columns:[]}});
 const valid={text:'Возвращает управление.',suggestions:[{address:0x8000,end:0x8000,type:'PROC',name:'return_control',role:'symbol',extentUnknown:false,comment:'Возврат',explanation:''}]};
 let calls=[];
 const repaired=await requestProcedureRecognition(input,async context=>{calls.push(context);return calls.length===1?{text:'not JSON',suggestions:[],diagnostics:[{code:'invalid_json'}],responsePreview:'not JSON',responseChars:8}:valid;},{taskId:'test'});
 assert.equal(repaired.suggestions[0].name,'RETURN_CONTROL');assert.equal(calls.length,2);assert(calls[1].startsWith(input.context));assert(calls[1].includes('$8000'));assert(calls[1].includes('not JSON'));assert.equal(logged.at(-1).operation,'result-rejected');assert.equal(logged.at(-1).address,0x8000);assert.equal(logged.at(-1).diagnostics[0].code,'invalid_json');
 assert.equal(logged.at(-1).reason,'invalid_json','Invalid JSON must not be reported as a missing entry label');
 let rejected=0;await assert.rejects(requestProcedureRecognition(input,async()=>{rejected++;return {...valid,suggestions:[]};}),/метку входа/);assert.equal(rejected,2,'No third correction request');
 for(const error of [Error('HTTP 429'),Error('Timeout'),Error('Проект или сеанс изменился')]){let requests=0;await assert.rejects(requestProcedureRecognition(input,async()=>{requests++;throw error;}),err=>err===error);assert.equal(requests,1,'Transport and stale-state errors must not retry');}
 let parseRequests=0;await requestProcedureRecognition(input,async()=>{if(++parseRequests===1)throw Error("Error invoking remote method: [AI_RESULT_INVALID_FORMAT] missing analysis");return valid;});assert.equal(parseRequests,2,'Stable IPC parser marker retries exactly once');
 let ranges=0;await requestProcedureRecognition(input,async()=>{ranges++;return ranges===1?{...valid,suggestions:[{...valid.suggestions[0],end:0x9000}]}:valid;});assert.equal(ranges,2);
 let empty=0;await requestProcedureRecognition(input,async()=>{empty++;return empty===1?{...valid,text:''}:valid;});assert.equal(empty,2);
 let invalidName=0;await requestProcedureRecognition(input,async()=>{invalidName++;return invalidName===1?{...valid,suggestions:[{...valid.suggestions[0],name:'3invalid'}]}:valid;});assert.equal(invalidName,2);
 let oversize=0;await assert.rejects(requestProcedureRecognition({...input,context:'X'.repeat(49999)},async()=>{oversize++;return {...valid,suggestions:[]};}),/метку входа/);assert.equal(oversize,1,'Evidence cannot be silently truncated for correction');assert.equal(logged.at(-1).reason,'context_limit');
 console.log('PASS procedure repair: one corrective attempt, detailed rejection log, normalization, exact root/range, IPC parse marker, transport/stale excluded and context preserved');
}finally{delete globalThis.window;await server.close();}
