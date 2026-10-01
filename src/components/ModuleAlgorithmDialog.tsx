import {useAiTasks,startModuleTask,cancelAiTask,finishAiTask,moduleTaskStillValid} from '../state/aiTasks';
import {analysisTimeEstimate,analysisTimeCaption} from '../backend/analysisTiming';
import {createPortal} from 'react-dom';
import {useEffect,useState} from 'react';
import {Sparkles,Save,Minimize2} from 'lucide-react';
import {store,updateProject} from '../state/debugger';
import {moduleAnalysisCaption} from '../backend/module-analysis';
import type {ProjectModule} from '../backend/types';
export function ModuleAlgorithmDialog({module,close,saved,existingTaskId}:{module:ProjectModule;close:()=>void;saved?:(description:string)=>void;existingTaskId?:string}){
 const [taskId,setTaskId]=useState<string|null>(existingTaskId||null);
 const tasks=useAiTasks(),task=tasks.find(t=>t.id===taskId);
 const [text,setText]=useState(task?.result||''),[saveError,setSaveError]=useState(''),[now,setNow]=useState(performance.now());
 useEffect(()=>{if(taskId)return;try{setTaskId(startModuleTask(module));}catch(error){setSaveError(String(error));}},[taskId,module.id]);
 const busy=!saveError&&(!task||['waiting','running'].includes(task.status)),error=saveError||task?.error||'',step={current:task?.current||0,total:task?.total||0},progress=task?.progress||'',summary=task?.summary||'';
 useEffect(()=>{if(task?.result)setText(task.result);},[task?.result]);
 useEffect(()=>{if(!busy)return;const timer=setInterval(()=>setNow(performance.now()),1000);return()=>clearInterval(timer);},[busy]);
 const remaining=step.current===step.total?1:Math.ceil(Math.max(0,step.total-step.current)/3)+1;
 const estimate=analysisTimeEstimate(task?.durations||[],remaining,task?.starts.length?Math.max(0,now-Math.min(...task.starts)):0);
 function save(){const state=store.get();if(!task||!moduleTaskStillValid(task)||!state.project){setSaveError('Состав модуля, его описание или сеанс изменились. Запустите анализ заново.');return;}updateProject({modules:state.project.modules!.map(m=>m.id===module.id?{...m,description:text.trim(),descriptionKind:'algorithm',algorithmAnalyzedAt:new Date().toISOString()}:m)});finishAiTask(taskId!);saved?.(text.trim());close();}
 return createPortal(<div className="modal-shade" onWheel={e=>e.stopPropagation()}><section className="settings-dialog module-analysis-dialog" role="dialog" aria-modal="true" aria-label="Анализ алгоритма модуля"><header><h2><Sparkles size={22}/> {moduleAnalysisCaption(module)}</h2>{busy&&<button className="module-analysis-minimize" aria-label="Свернуть в задачи" title="Свернуть в задачи" onClick={close}><Minimize2 size={18}/></button>}</header><strong>{module.name}</strong><p>{summary}</p>{busy?<div className="module-analysis-progress"><ol aria-label="Этапы анализа">{['Обзор','Изучение кода','Описание алгоритма'].map((name,i)=><li key={name} className={(step.current===1?0:step.current<step.total?1:2)===i?'active':''}>{i+1}. {name}</li>)}</ol><progress aria-label="Прогресс анализа модуля" max={step.total||1} value={Math.max(0,step.current-1)}/><p role="status" className="module-analysis-status"><span>{progress}{step.total>0&&<span> · Завершено {Math.max(0,step.current-1)} из {step.total} этапов</span>}</span>{estimate&&<span className="module-analysis-eta" aria-label="Оставшееся время анализа">{analysisTimeCaption(estimate)}</span>}</p></div>:!error&&<label>Описание алгоритма<small className="module-description-guide">Краткое назначение, шаги работы и перечень основных данных (до 50 слов).</small><textarea aria-label="Описание алгоритма модуля" value={text} onChange={e=>setText(e.target.value)}/></label>}{error&&<p role="alert">{error}</p>}<div className="panel-tools"><button disabled={busy||!text.trim()||!!error} onClick={save}><Save size={16}/> Сохранить описание</button><button onClick={()=>{if(busy&&taskId)cancelAiTask(taskId);close();}}>{busy?'Отменить':'Закрыть'}</button></div></section></div>,document.body);
}
