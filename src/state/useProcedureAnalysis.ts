import {useState} from 'react';
import {store,updateProject} from './debugger';
import {procedureAnalysisInput,applyProcedureAnalysis} from '../backend/procedure-analysis';
/** Shared automatic analysis for unknown targets; never changes navigation. */
export function useProcedureAnalysis(){
 const [analyzing,setAnalyzing]=useState<number|null>(null),[error,setError]=useState('');
 async function analyze(address:number){
  if(analyzing!==null)return;const before=store.get();if(!before.project||!before.snapshot)return;
  setAnalyzing(address);setError('');
  try{
   const input=procedureAnalysisInput(address,before.project.labels,before.snapshot);
   const result=await window.desktop!.analyzeAssembly(input.context),current=store.get();
   if(current.project?.id!==before.project.id||current.session!==before.session||!current.snapshot)throw Error('Проект или сеанс изменился. Повторите анализ.');
   const mapping=(snapshot:typeof before.snapshot)=>JSON.stringify([snapshot?.pages,snapshot?.memorySlots]);
   if(mapping(current.snapshot)!==mapping(before.snapshot)||input.rows.some(row=>row.bytes.some((byte,index)=>current.snapshot!.cpu[row.address+index]!==byte)))throw Error('Код или карта памяти изменились во время анализа. Повторите запрос.');
   const rootLabels=(labels:typeof before.project.labels)=>JSON.stringify(labels.filter(l=>l.space==='cpu'&&l.address===input.address));
   if(rootLabels(current.project.labels)!==rootLabels(before.project.labels))throw Error('Разметка этого адреса изменилась во время анализа. Повторите запрос.');
   updateProject({labels:applyProcedureAnalysis(current.project.labels,input,result,current.snapshot)});
  }catch(error){setError(String(error).replace(/^Error: /,''));}finally{setAnalyzing(null);}
 }
 return {analyzing,error,analyze};
}
