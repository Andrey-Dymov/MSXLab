import {requestProcedureRecognition} from './procedureRecognition';
import {queuedAi,reportAiError} from '../state/aiTasks';
import {useState,useRef} from 'react';
import {store,updateProject} from './debugger';
import {procedureAnalysisInput,applyProcedureAnalysis} from '../backend/procedure-analysis';
/** Shared automatic analysis for unknown targets; never changes navigation. */
export function useProcedureAnalysis(){
 const pending=useRef(new Set<number>()),[addresses,setAddresses]=useState<number[]>([]),[error,setError]=useState('');const analyzing=addresses[0]??null;const activeAddresses=new Set(addresses);
 async function analyze(address:number){
  if(pending.current.has(address))return;const before=store.get();if(!before.project||!before.snapshot)return;
  pending.current.add(address);setAddresses([...pending.current]);setError('');
  try{
   const input=procedureAnalysisInput(address,before.project.labels,before.snapshot);
   const result=await requestProcedureRecognition(input,context=>queuedAi('Процедура $'+address.toString(16).toUpperCase(),()=>window.desktop!.analyzeAssembly(context,{address,end:input.end,project:before.project!.id})),{project:before.project.id}),current=store.get();
   if(current.project?.id!==before.project.id||current.session!==before.session||!current.snapshot)throw Error('Проект или сеанс изменился. Повторите анализ.');
   const mapping=(snapshot:typeof before.snapshot)=>JSON.stringify([snapshot?.pages,snapshot?.memorySlots]);
   if(mapping(current.snapshot)!==mapping(before.snapshot)||input.rows.some(row=>row.bytes.some((byte,index)=>current.snapshot!.cpu[row.address+index]!==byte)))throw Error('Код или карта памяти изменились во время анализа. Повторите запрос.');
   const rootLabels=(labels:typeof before.project.labels)=>JSON.stringify(labels.filter(l=>l.space==='cpu'&&l.address===input.address));
   if(rootLabels(current.project.labels)!==rootLabels(before.project.labels))throw Error('Разметка этого адреса изменилась во время анализа. Повторите запрос.');
   updateProject({labels:applyProcedureAnalysis(current.project.labels,input,result,current.snapshot)});
  }catch(error){reportAiError(error,{operation:'procedure-analysis',address});setError(String(error).replace(/^Error: /,''));}finally{pending.current.delete(address);setAddresses([...pending.current]);}
 }
 return {analyzing,activeAddresses,error,analyze};
}
