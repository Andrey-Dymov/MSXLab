import {AiErrorLog} from './AiErrorLog';
import {useState} from 'react';
import {useAiTasks,cancelAiTask,removeAiTask} from '../state/aiTasks';
import {store} from '../state/debugger';
import {ModuleAlgorithmDialog} from './ModuleAlgorithmDialog';
import {ModulePseudocodeDialog} from './ModulePseudocodeDialog';
import {ListTodo,X} from 'lucide-react';
export function AiTasksPanel(){
 const [showLog,setShowLog]=useState(false);
 const tasks=useAiTasks(),[open,setOpen]=useState(false),[review,setReview]=useState<string|null>(null);
 const shown=tasks.filter(t=>t.status!=='saved'),task=tasks.find(t=>t.id===review),pending=shown.filter(t=>t.status==='running'||t.status==='waiting').length;
 const working=shown.filter(t=>t.status==='running'),queued=shown.filter(t=>t.status==='waiting'),current=working[0]||queued[0];
 const currentName=current?.activeNames?.length?current.activeNames.join(', '):current?.name||'';
 const shortName=current?(currentName.match(/\$[0-9A-F]{4}\b/i)?.[0]||(currentName.length>24?currentName.slice(0,23)+'…':currentName)):'';
 const caption=pending?shortName+(current?.batch?' · '+current.current+'/'+current.total:'')+(pending>1?' · ещё '+(pending-1):''):shown.length+' завершено';
 if(!shown.length)return null;
 return <>{showLog&&<AiErrorLog close={()=>setShowLog(false)}/>} {task?.module&&(task.kind==='pseudocode'?<ModulePseudocodeDialog module={task.module} existingTaskId={task.id} close={()=>setReview(null)}/>:<ModuleAlgorithmDialog module={task.module} existingTaskId={task.id} close={()=>setReview(null)}/>)}<aside className="ai-tasks-panel" aria-label="Задачи ИИ" data-ai-pending={pending}><button className="ai-tasks-toggle" onClick={()=>setOpen(v=>!v)} aria-expanded={open} title={pending?[...working,...queued].map(t=>t.name).join(' · '):undefined}><ListTodo size={16}/> Задачи ИИ · {caption}</button>{open&&<div className="ai-tasks-list"><button onClick={()=>setShowLog(true)}>Журнал ошибок ИИ</button>{shown.map(t=><section key={t.id}><strong>{t.name}</strong><small>{t.progress}</small>{t.total>1&&<progress max={t.total} value={t.batch?t.current:t.status==='ready'?t.total:Math.max(0,t.current-1)} aria-label={'Прогресс '+t.name}/>} {t.batch&&<small>Обработано {t.current}/{t.total} · сохранено {t.completed||0} · ошибок {t.failed||0}{!!t.skipped&&' · пропущено '+t.skipped}{t.remaining!==undefined&&' · осталось неизвестных '+t.remaining}</small>}{t.items&&<details><summary>Блоки ({t.items.length})</summary>{t.items.map(item=><small key={item.kind+':'+item.address}>${item.address.toString(16).toUpperCase()} · {item.kind==='data'?'данные':'код'} · {item.references} ссылок · {({waiting:'в очереди',running:'анализ',saved:'сохранено',failed:'ошибка',skipped:'пропущено'})[item.status]}{item.error&&' · '+item.error}</small>)}</details>}{t.error&&<small role="alert">{t.error}</small>}<div>{t.module&&['waiting','running','ready','error'].includes(t.status)&&t.project===store.get().project?.id&&t.session===store.get().session&&<button onClick={()=>setReview(t.id)}>{t.status==='ready'?'Проверить результат':'Открыть'}</button>}{['waiting','running'].includes(t.status)?<button onClick={()=>cancelAiTask(t.id)}>Отменить</button>:<button aria-label={'Убрать задачу '+t.name} onClick={()=>removeAiTask(t.id)}><X size={14}/></button>}</div></section>)}</div>}</aside></>;
}
