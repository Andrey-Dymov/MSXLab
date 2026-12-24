import {useSyncExternalStore} from 'react';
import {store} from './debugger';
import {moduleAnalysisInput,moduleAnalysisStamp,analyzeModule} from '../backend/module-analysis';
import {generateModulePseudocode} from '../backend/module-pseudocode';
import type {ProjectModule} from '../backend/types';
export type AiTask={kind?:'pseudocode';batch?:boolean;batchKey?:string;completed?:number;failed?:number;skipped?:number;remaining?:number;activeNames?:string[];failures?:{address:number;error:string}[];items?:{address:number;kind:'code'|'data';name:string;references:number;status:'waiting'|'running'|'saved'|'failed'|'skipped';error?:string}[];id:string;name:string;status:'waiting'|'running'|'ready'|'error'|'cancelled'|'saved';progress:string;current:number;total:number;result?:string;error?:string;module?:ProjectModule;project?:string;session?:number;stamp?:string;summary?:string;durations:number[];starts:number[];cancelled?:boolean};
let tasks:AiTask[]=[],active=0;const listeners=new Set<()=>void>(),queue:Array<()=>void>=[];
function emit(){tasks=[...tasks];listeners.forEach(fn=>fn());}
export const aiTasks={get:()=>tasks,subscribe:(fn:()=>void)=>{listeners.add(fn);return()=>{listeners.delete(fn);};}};
export const useAiTasks=()=>useSyncExternalStore(aiTasks.subscribe,aiTasks.get);
function patch(id:string,data:Partial<AiTask>){tasks=tasks.map(t=>t.id===id?{...t,...data}:t);emit();}
function add(name:string,data:Partial<AiTask>={}){const task:AiTask={id:crypto.randomUUID(),name,status:'waiting',progress:'В очереди',current:0,total:1,durations:[],starts:[],...data};tasks=[...tasks,task];emit();return task.id;}
export const createAiTask=add;
export const updateAiTask=patch;
export function reportAiError(error:unknown,details:Record<string,unknown>={}){void window.desktop?.logAiError?.({operation:'analysis',project:store.get().project?.id,...details,error:String(error).slice(0,12000)}).catch(()=>{});}
function pump(){while(active<3&&queue.length){active++;queue.shift()!();}}
export function cancelAiTask(id:string){patch(id,{cancelled:true,status:'cancelled',progress:'Отменено'});}
export function finishAiTask(id:string){patch(id,{status:'saved'});}
export function removeAiTask(id:string){const task=tasks.find(t=>t.id===id);if(task&&(task.status==='waiting'||task.status==='running'))return;tasks=tasks.filter(t=>t.id!==id);emit();}
/** One shared FIFO, including module parts and independent AI tools. */
export function queuedAi<T>(name:string,request:()=>Promise<T>,owner?:string):Promise<T>{
 const id=owner||add(name);return new Promise((resolve,reject)=>{queue.push(()=>{void (async()=>{const task=tasks.find(t=>t.id===id);if(!task||task.cancelled)throw Error('Анализ отменён.');const start=performance.now();patch(id,{status:'running',starts:[...task.starts,start],progress:owner?task.progress:'Выполняется'});try{const result=await request();const current=tasks.find(t=>t.id===id);if(!current||current.cancelled)throw Error('Анализ отменён.');patch(id,{durations:[...current.durations,performance.now()-start],...(owner?{}:{status:'ready',current:1,progress:'Готово'})});return result;}finally{const current=tasks.find(t=>t.id===id);if(current)patch(id,{starts:current.starts.filter(s=>s!==start)});}})().then(resolve,error=>{const task=tasks.find(t=>t.id===id);if(task&&!task.cancelled){reportAiError(error,{taskId:id,module:task.module?.id,stage:task.progress,current:task.current,total:task.total});if(!owner)patch(id,{status:'error',error:String(error),progress:'Ошибка'});}reject(error);}).finally(()=>{active--;pump();});});pump();});
}
export function startModuleTask(module:ProjectModule,force=false){return startModuleGeneration(module,force);}
export function startModulePseudocodeTask(module:ProjectModule,force=false){return startModuleGeneration(module,force,'pseudocode');}
function startModuleGeneration(module:ProjectModule,force=false,kind?:'pseudocode'){
 const state=store.get();if(!state.project||!state.snapshot)throw Error('Нет открытого проекта или снимка памяти.');
 const persisted=state.project.modules?.find(m=>m.id===module.id);if(!persisted)throw Error('Сначала сохраните модуль.');module=persisted;
 const existing=tasks.find(t=>t.kind===kind&&t.module?.id===module.id&&t.project===state.project!.id&&t.session===state.session&&(['waiting','running'].includes(t.status)||(t.status==='ready'&&t.stamp===moduleAnalysisStamp(state.project!,module))));if(existing&&!force)return existing.id;
 const id=add((kind==='pseudocode'?'Псевдокод · ':'')+module.name,{kind,module,project:state.project.id,session:state.session,total:0});
 void (async()=>{const input=moduleAnalysisInput(state.project!,module,state.snapshot!);patch(id,{stamp:input.stamp,total:input.chunks.length+2,summary:input.chunks.length+' частей кода · '+input.codeCount+' блоков кода · '+input.dataCount+' блоков данных'+(input.unavailable?' · '+input.unavailable+' недоступных блоков':'')});const result=await (kind==='pseudocode'?generateModulePseudocode:analyzeModule)(input,request=>queuedAi(module.name,()=>{const current=store.get();if(current.project?.id!==state.project!.id||current.session!==state.session)throw Error('Проект или сеанс изменился. Повторите анализ.');return window.desktop!.askAssembly({...request,diagnostic:{...request.diagnostic,module:module.id,project:state.project!.id,taskId:id}});},id),(current,total)=>{const task=tasks.find(t=>t.id===id);if(task?.cancelled)throw Error('Анализ отменён.');patch(id,{current,total,progress:current===1?'Обзор состава модуля…':current<total?'Изучение кода · завершено частей '+Math.max(0,current-2)+' из '+(total-2):kind==='pseudocode'?'Создание псевдокода…':'Объединение алгоритма…'});});const current=tasks.find(t=>t.id===id);if(!current?.cancelled)patch(id,{result,status:'ready',current:input.chunks.length+2,progress:'Готово к проверке'});})().catch(error=>{const task=tasks.find(t=>t.id===id);if(task&&!task.cancelled){reportAiError(error,{operation:kind==='pseudocode'?'module-pseudocode':'module-analysis',taskId:id,module:module.id,project:state.project!.id,stage:task.progress,current:task.current,total:task.total,summary:task.summary});patch(id,{status:'error',cancelled:true,error:String(error),progress:'Ошибка'});}});
 return id;
}
export function moduleTaskStillValid(task:AiTask){const state=store.get(),module=state.project?.modules?.find(m=>m.id===task.module?.id);return !!state.project&&!!module&&state.project.id===task.project&&state.session===task.session&&moduleAnalysisStamp(state.project,module)===task.stamp;}
