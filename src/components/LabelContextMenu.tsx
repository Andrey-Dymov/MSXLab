import {ArrowUpRight,PanelTop,Sparkles,SquarePen,Shapes,CirclePause,Eye,Trash2} from 'lucide-react';
import {createPortal} from 'react-dom';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {labelTypes,labelTypeCaption} from '../backend/research';
import {labelView} from '../backend/labelView';
import {watchAddress,pinWatch} from '../backend/watchActions';
import {store,updateProject,select} from '../state/debugger';
import {t as tr} from '../i18n';
import type {Label} from '../backend/types';
export function LabelContextMenu({label,x,y,close,edit,rename,remove,open}:{label:Label;x:number;y:number;close:()=>void;edit:(l:Label)=>void;rename:(l:Label)=>void;remove:(l:Label)=>void;open:(kind:any,preferences:any)=>void}){
 const menu=useRef<HTMLDivElement>(null),[position,setPosition]=useState({left:x,top:y});
 const project=useRef(store.get().project?.id);
 useLayoutEffect(()=>{const r=menu.current?.getBoundingClientRect();if(r)setPosition({left:Math.max(8,Math.min(x,innerWidth-r.width-8)),top:Math.max(8,Math.min(y,innerHeight-r.height-8))});},[x,y]);
 useEffect(()=>{const hide=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};window.addEventListener('keydown',hide);return()=>window.removeEventListener('keydown',hide);},[close]);
 function action(fn:(current:Label)=>void){const s=store.get(),current=s.project?.labels.find(l=>l.id===label.id);if(s.project?.id===project.current&&current)fn(current);close();}
 return createPortal(<><div className="label-context-dismiss" onMouseDown={close} onContextMenu={e=>{e.preventDefault();close();}}/><div className="label-context-menu" style={position} ref={menu} role="menu" aria-label={tr('Действия с меткой')}>
 <strong>{label.name}</strong>
 <button role="menuitem" onClick={()=>action(l=>{select(l.address,l.space);if(l.space==='cpu')window.dispatchEvent(new CustomEvent('msxlab:label-entry',{detail:l}));})}><ArrowUpRight size={16} aria-hidden="true"/>{tr('Перейти к адресу')}</button>
 <button role="menuitem" onClick={()=>action(l=>{const v=labelView(l);open(v.kind,v.preferences);})}><PanelTop size={16} aria-hidden="true"/>{tr('Открыть просмотр блока')}</button>
 <button role="menuitem" onClick={()=>action(rename)}><Sparkles size={16} aria-hidden="true"/>{tr('ИИ название')}</button>
 <button role="menuitem" onClick={()=>action(edit)}><SquarePen size={16} aria-hidden="true"/>{tr('Редактировать')}</button>
 <label><span className="label-context-caption"><Shapes size={16} aria-hidden="true"/>{tr('Изменить тип')}</span><select aria-label={tr('Изменить тип')} value={label.type} onChange={e=>{const type=e.target.value;action(l=>{const s=store.get();if(!s.project)return;updateProject({labels:s.project.labels.map(item=>item.id===l.id?{...item,type,extentUnknown:type==='PROC'?item.extentUnknown:false,aiRole:type==='AREA'?'group':type==='COMMENT'?item.aiRole==='summary'?'summary':'action':'symbol'}:item)});});}}>{!labelTypes.includes(label.type)&&<option>{label.type}</option>}{labelTypes.map(type=><option key={type} value={type}>{labelTypeCaption(type)}</option>)}</select></label>
 {!label.memoryScope&&label.type.startsWith('DATA')&&label.space!=='rom'&&<><button role="menuitem" onClick={()=>action(l=>watchAddress(l.address,l.space,l.end))}><CirclePause size={16} aria-hidden="true"/>{tr('Остановиться при записи')}</button>{label.space==='cpu'&&<button role="menuitem" onClick={()=>action(l=>pinWatch(l.address))}><Eye size={16} aria-hidden="true"/>{tr('Добавить в наблюдение')}</button>}</>}
 <button role="menuitem" onClick={()=>action(remove)}><Trash2 size={16} aria-hidden="true"/>{tr('Удалить')}</button>
 </div></>,document.body);
}
