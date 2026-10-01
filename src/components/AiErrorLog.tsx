import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
export function AiErrorLog({close}:{close:()=>void}){
 const [log,setLog]=useState<{path:string;entries:Record<string,unknown>[]} | null>(null),[error,setError]=useState('');
 async function refresh(){try{setLog(await window.desktop!.readAiLog());setError('');}catch(e){setError(String(e));}}
 useEffect(()=>{void refresh();},[]);
 return createPortal(<div className="modal-shade" onWheel={e=>e.stopPropagation()}><section className="settings-dialog" role="dialog" aria-modal="true" aria-label="Журнал ошибок ИИ"><h2>Журнал ошибок ИИ</h2><p>Последние 100 записей. Этапы, размеры запросов и ответы сервера помогают разобраться в сбоях.</p>{log&&<><small>{log.path}</small><pre style={{maxHeight:'55vh',overflow:'auto',whiteSpace:'pre-wrap',fontSize:12}}>{log.entries.length?log.entries.slice().reverse().map(entry=>JSON.stringify(entry,null,2)).join('\n\n'):'Ошибок пока нет.'}</pre></>}{error&&<p role="alert">{error}</p>}<div className="panel-tools"><button onClick={()=>void refresh()}>Обновить журнал</button><button onClick={()=>void window.desktop!.openAiLog().catch(e=>setError(String(e)))}>Показать файл</button><button onClick={close}>Закрыть</button></div></section></div>,document.body);
}
