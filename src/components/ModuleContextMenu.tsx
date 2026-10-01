import {createPortal} from 'react-dom';import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Sparkles,SquarePen} from 'lucide-react';import {moduleAnalysisCaption} from '../backend/module-analysis';import type {ProjectModule} from '../backend/types';import {store} from '../state/debugger';
export function ModuleContextMenu({module,x,y,close,edit,analyze}:{module:ProjectModule;x:number;y:number;close:()=>void;edit:(m:ProjectModule)=>void;analyze:(m:ProjectModule)=>void}){
 const ref=useRef<HTMLDivElement>(null),[position,setPosition]=useState({left:x,top:y}),origin=useRef(store.get().project?.id);
 useLayoutEffect(()=>{const r=ref.current?.getBoundingClientRect();if(r)setPosition({left:Math.max(8,Math.min(x,innerWidth-r.width-8)),top:Math.max(8,Math.min(y,innerHeight-r.height-8))});},[x,y]);
 useEffect(()=>{const handler=(e:KeyboardEvent)=>{if(e.key==='Escape')close();};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[close]);
 function action(fn:(m:ProjectModule)=>void){const state=store.get(),current=state.project?.modules?.find(m=>m.id===module.id);if(state.project?.id===origin.current&&current)fn(current);close();}
 return createPortal(<><div className="label-context-dismiss" onMouseDown={close} onContextMenu={e=>{e.preventDefault();close();}}/><div ref={ref} className="label-context-menu" role="menu" aria-label="Действия с модулем" style={position}><strong>{module.name}</strong><button role="menuitem" onClick={()=>action(analyze)}><Sparkles size={16}/>{moduleAnalysisCaption(module)}</button><button role="menuitem" onClick={()=>action(edit)}><SquarePen size={16}/>Редактировать модуль</button></div></>,document.body);
}
