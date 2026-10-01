import {AnalysisResultError,validateProcedureResult,procedureAnalysisInput} from '../backend/procedure-analysis';
import type {Desktop} from '../backend/types';
import {reportAiError} from './aiTasks';

type AssemblyResult=Awaited<ReturnType<Desktop['analyzeAssembly']>>;
type ResponseDetails={diagnostics?:unknown;responsePreview?:string;responseChars?:number};

function recoverableResultError(error:unknown):boolean{
 if(error instanceof AnalysisResultError)return error.recoverable;
 // Electron does not retain custom error fields across IPC. Only explicit model-result
 // markers qualify here: HTTP failures, cancellation and timeouts must never retry.
 return /\[AI_RESULT_(?:INVALID_JSON|INVALID_FORMAT|INVALID_RESULT|MISSING_ANALYSIS)\]/.test(String(error));
}
function responseDetails(result:AssemblyResult|undefined,error:unknown){
 const detail=(result||error||{}) as ResponseDetails;
 let preview=detail.responsePreview;
 if(!preview&&result)preview=JSON.stringify({text:result.text,title:result.title,suggestions:result.suggestions});
 return {diagnostics:detail.diagnostics,responsePreview:preview?.slice(0,2000),responseChars:detail.responseChars??preview?.length};
}
/** Correct malformed model output once. Callers retain queueing and stale-state guards. */
export async function requestProcedureRecognition(input:ReturnType<typeof procedureAnalysisInput>,request:(context:string)=>Promise<AssemblyResult>,diagnostic:Record<string,unknown>={}):Promise<AssemblyResult>{
 let context=input.context;
 for(let attempt=1;attempt<=2;attempt++){
  let result:AssemblyResult|undefined;
  try{
   result=await request(context);
   return validateProcedureResult(input,result);
  }catch(error){
   if(!recoverableResultError(error))throw error;
   const detail=responseDetails(result,error);
   reportAiError(error,{...diagnostic,operation:'result-rejected',address:input.address,end:input.end,attempt,reason:error instanceof AnalysisResultError?error.code:'invalid_result',...detail,...(error instanceof AnalysisResultError?{validation:error.details}:{})});
   if(attempt===2)throw error;
   const address='$'+input.address.toString(16).toUpperCase().padStart(4,'0'),end='$'+input.end.toString(16).toUpperCase().padStart(4,'0');
   const correction='\n\nИсправь только формат и разметку предыдущего ответа. Причина отклонения: '+String(error).slice(0,600)+'. Верни JSON по заданной схеме: непустой analysis и labels. Обязательно включи корневую метку типа PROC, role symbol, address "'+address+'", end "'+end+'", допустимое имя латиницей и description. Не добавляй Markdown вокруг JSON. Предыдущий ответ (фрагмент):\n'+(detail.responsePreview||'(ответ не доступен)');
   // Never truncate assembler evidence to make a repair request fit the backend limit.
   if(input.context.length+correction.length>50000){reportAiError('Повторное исправление не выполнено: контекст превышает лимит.',{...diagnostic,operation:'result-repair-skipped',address:input.address,end:input.end,contextChars:input.context.length,repairChars:correction.length,reason:'context_limit'});throw error;}
   context=input.context+correction;
  }
 }
 throw Error('Не удалось исправить результат анализа.');
}
