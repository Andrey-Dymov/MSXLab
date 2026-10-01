import {queuedAi} from '../state/aiTasks';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {MessageCircle,Send} from 'lucide-react';
import {t as tr} from '../i18n';
export function AssemblyQuestion({context,range,close}:{context:string;range:string;close:()=>void}){
 const [question,setQuestion]=useState(''),[answer,setAnswer]=useState(''),[answeredQuestion,setAnsweredQuestion]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const request=useRef(0);
 useEffect(()=>()=>{request.current++;},[]);
 async function ask(){if(!question.trim()||busy)return;const ticket=++request.current,input=question.trim();setBusy(true);setError('');setAnswer('');setAnsweredQuestion(input);try{const result=await queuedAi('Запрос по коду',()=>window.desktop!.askAssembly({context,question:input}));if(ticket===request.current)setAnswer(result.text);}catch(e){if(ticket===request.current)setError(String(e));}finally{if(ticket===request.current)setBusy(false);}}
 return createPortal(<div className="modal-shade" onWheel={e=>e.stopPropagation()} onKeyDown={e=>{e.stopPropagation();if(e.key==='Escape')close();}}><section className="settings-dialog selection-dialog" role="dialog" aria-modal="true" aria-label={tr('Запрос ИИ')}><h2><MessageCircle size={18} aria-hidden="true"/> {tr('Запрос ИИ')}</h2><p>{range}</p><label>{tr('Ваш вопрос')}<textarea autoFocus maxLength={10000} aria-label={tr('Ваш вопрос')} value={question} disabled={busy} onChange={e=>setQuestion(e.target.value)} placeholder={tr('Что вы хотите узнать об этом коде?')} onKeyDown={e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();void ask();}}}/></label>{busy&&<p role="status">{tr('Подготовка ответа…')}</p>}{answer&&<div className="assembly-question-answer"><strong>{answeredQuestion}</strong><div>{answer}</div></div>}{error&&<p role="alert">{error}</p>}<div className="panel-tools"><button disabled={busy||!question.trim()} onClick={()=>void ask()}><Send size={16} aria-hidden="true"/>{tr('Отправить')}</button><button onClick={close}>{tr('Закрыть')}</button></div></section></div>,document.body);
}
