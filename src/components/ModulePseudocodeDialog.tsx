import {createPortal} from 'react-dom';
import {useEffect,useState} from 'react';
import {Sparkles,Save,Copy,Minimize2,RotateCw} from 'lucide-react';
import {useAiTasks,startModulePseudocodeTask,cancelAiTask,finishAiTask,moduleTaskStillValid} from '../state/aiTasks';
import {analysisTimeEstimate,analysisTimeCaption} from '../backend/analysisTiming';
import {moduleAnalysisStamp} from '../backend/module-analysis';
import {validateModulePseudocode} from '../backend/module-pseudocode';
import {store,updateProject} from '../state/debugger';
import type {ProjectModule} from '../backend/types';

export function ModulePseudocodeDialog({module,close,saved,existingTaskId}:{module:ProjectModule;close:()=>void;saved?:(pseudocode:string)=>void;existingTaskId?:string}){
 const tasks=useAiTasks(),[taskId,setTaskId]=useState<string|null>(existingTaskId||null),task=tasks.find(t=>t.id===taskId);
 const [text,setText]=useState(task?.result||module.pseudocode||''),[saveError,setSaveError]=useState(''),[copied,setCopied]=useState(false),[now,setNow]=useState(performance.now());
 const [initial]=useState(()=>{const state=store.get(),current=state.project?.modules?.find(m=>m.id===module.id);return {project:state.project?.id,session:state.session,stamp:state.project&&current?moduleAnalysisStamp(state.project,current):null};});
 const [started,setStarted]=useState(!!existingTaskId||!!module.pseudocode);
 useEffect(()=>{if(started)return;setStarted(true);try{setTaskId(startModulePseudocodeTask(module));}catch(error){setSaveError(String(error));}},[started,module.id]);
 const busy=!!task&&['waiting','running'].includes(task.status),error=saveError||task?.error||'',step={current:task?.current||0,total:task?.total||0};
 useEffect(()=>{if(task?.result){setText(task.result);setCopied(false);}},[task?.result]);
 useEffect(()=>{if(!busy)return;const timer=setInterval(()=>setNow(performance.now()),1000);return()=>clearInterval(timer);},[busy]);
 const remaining=step.current===step.total?1:Math.ceil(Math.max(0,step.total-step.current)/3)+1;
 const estimate=analysisTimeEstimate(task?.durations||[],remaining,task?.starts.length?Math.max(0,now-Math.min(...task.starts)):0);
 const lines=text.trim()?text.trim().split(/\r?\n/).length:0;
 function repeat(){setSaveError('');setCopied(false);try{setTaskId(startModulePseudocodeTask(module,true));}catch(error){setSaveError(String(error));}}
 function save(){
  const state=store.get(),current=state.project?.modules?.find(m=>m.id===module.id);
  if(!state.project||!current||(taskId&&!task)||(task?!moduleTaskStillValid(task):state.project.id!==initial.project||state.session!==initial.session||moduleAnalysisStamp(state.project,current)!==initial.stamp)){setSaveError('Состав модуля, его описание или сеанс изменились. Запустите анализ заново.');return;}
  const validationError=validateModulePseudocode(text);if(validationError){setSaveError(validationError);return;}
  const value=text.trim();updateProject({modules:state.project.modules!.map(m=>m.id===module.id?{...m,pseudocode:value,pseudocodeAnalyzedAt:new Date().toISOString()}:m)});
  if(taskId)finishAiTask(taskId);saved?.(value);close();
 }
 async function copy(){try{await navigator.clipboard.writeText(text);setCopied(true);}catch{setSaveError('Не удалось скопировать псевдокод. Выделите текст и скопируйте вручную.');}}
 return createPortal(<div className="modal-shade" onWheel={e=>e.stopPropagation()}><section className="settings-dialog module-analysis-dialog module-pseudocode-dialog" role="dialog" aria-modal="true" aria-label="Псевдокод модуля"><header><h2><Sparkles size={22}/> Псевдокод модуля</h2>{busy&&<button className="module-analysis-minimize" aria-label="Свернуть в задачи" title="Свернуть в задачи" onClick={close}><Minimize2 size={18}/></button>}</header><strong>{module.name}</strong>{task?.summary&&<p>{task.summary}</p>}{busy?<div className="module-analysis-progress"><ol aria-label="Этапы анализа">{['Обзор','Изучение кода','Псевдокод'].map((name,i)=><li key={name} className={(step.current===1?0:step.current<step.total?1:2)===i?'active':''}>{i+1}. {name}</li>)}</ol><progress aria-label="Прогресс анализа модуля" max={step.total||1} value={Math.max(0,step.current-1)}/><p role="status" className="module-analysis-status"><span>{task?.progress}{step.total>0&&<span> · Завершено {Math.max(0,step.current-1)} из {step.total} этапов</span>}</span>{estimate&&<span className="module-analysis-eta" aria-label="Оставшееся время анализа">{analysisTimeCaption(estimate)}</span>}</p></div>:<label>Псевдокод<small className="module-description-guide">Одна функция, не более 120 строк. Комментарии поясняют смысловые блоки. Неизвестные действия отмечаются: «// Тут обработка действия …».</small><textarea aria-label="Псевдокод модуля" value={text} spellCheck={false} onChange={e=>{setText(e.target.value);setSaveError('');setCopied(false);}}/><small className={'module-pseudocode-line-count'+(lines>120?' over-limit':'')} aria-live="polite">Строк: {lines} / 120</small></label>}{error&&<p role="alert">{error}</p>}<div className="panel-tools"><button disabled={busy||!text.trim()} onClick={copy}><Copy size={16}/> {copied?'Скопировано':'Копировать'}</button><button disabled={busy||!text.trim()||lines>120||!!task?.error} onClick={save}><Save size={16}/> Сохранить</button><button disabled={busy} onClick={repeat}><RotateCw size={16}/> Повторить анализ</button><button onClick={()=>{if(busy&&taskId)cancelAiTask(taskId);close();}}>{busy?'Отменить':'Закрыть'}</button></div></section></div>,document.body);
}
