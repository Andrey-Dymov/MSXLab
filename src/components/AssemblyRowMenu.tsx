import {Sparkles,Tags,SquarePen,CirclePause,Database,FileCode2} from 'lucide-react';
import {createPortal} from 'react-dom';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {hex} from '../backend/disassemble';
import {t as tr} from '../i18n';
import {useOpenView} from '../state/panelActions';
export function AssemblyRowMenu({address,x,y,close,showLabel,edit,breakpoint,analyzeData,rename}:{address:number;x:number;y:number;close:()=>void;showLabel?:()=>void;edit:()=>void;breakpoint?:()=>void;analyzeData?:()=>void;rename?:()=>void}){
 const openView=useOpenView();
 const menu=useRef<HTMLDivElement>(null),[position,setPosition]=useState({left:x,top:y});
 useLayoutEffect(()=>{const r=menu.current?.getBoundingClientRect();if(r)setPosition({left:Math.max(8,Math.min(x,innerWidth-r.width-8)),top:Math.max(8,Math.min(y,innerHeight-r.height-8))});},[x,y]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[close]);
 function action(fn:()=>void){close();fn();}
 return createPortal(<><div className="label-context-dismiss" onMouseDown={close} onContextMenu={e=>{e.preventDefault();close();}}/><div className="label-context-menu" role="menu" aria-label={tr('Действия со строкой ассемблера')} style={position} ref={menu}><strong>${hex(address)}</strong><button role="menuitem" disabled={!showLabel} title={!showLabel?tr('Для этой строки ещё нет метки'):undefined} onClick={()=>showLabel&&action(showLabel)}><Tags size={16} aria-hidden="true"/>{tr('Показать в списке меток')}</button><button role="menuitem" onClick={()=>action(()=>openView('duad',{startAddress:address}))}><FileCode2 size={16} aria-hidden="true"/>{tr('Открыть в DUAD')}</button><button role="menuitem" onClick={()=>action(edit)}><SquarePen size={16} aria-hidden="true"/>{tr('Создать / редактировать метку')}</button>{rename&&<button role="menuitem" onClick={()=>action(rename)}><Sparkles size={16} aria-hidden="true"/>{tr('ИИ название')}</button>}{analyzeData&&<button role="menuitem" onClick={()=>action(analyzeData)}><Database size={16} aria-hidden="true"/>{tr('Определить данные ИИ')}</button>}{breakpoint&&<button role="menuitem" onClick={()=>action(breakpoint)}><CirclePause size={16} aria-hidden="true"/>{tr('Включить / выключить точку останова')}</button>}</div></>,document.body);
}
