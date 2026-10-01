import {useState,useRef,useEffect} from 'react';
import {createPortal} from 'react-dom';
import type {Annotation} from '../backend/annotations';
import {resolveAnnotations} from '../backend/annotations';
import type {ResearchRow} from '../backend/research';
import type {Label,Snapshot} from '../backend/types';
import {useDebugger} from '../state/debugger';
/** One renderer for project labels and context-resolved reference entries. */
export function StandardReference({row,rows=[],entriesOverride,dos=false,file=false,hideRangeComments=false,snapshotOverride,labels}:{labels?:Label[];snapshotOverride?:Snapshot;entriesOverride?:Annotation[];row?:ResearchRow;rows?:ResearchRow[];dos?:boolean;file?:boolean;hideRangeComments?:boolean}){
 const s=useDebugger();
 const [hover,setHover]=useState<{text:string;left:number;top:number}|null>(null);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 function keep(){if(timer.current)clearTimeout(timer.current);}
 function hide(){keep();timer.current=setTimeout(()=>setHover(null),150);}
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 const entries=entriesOverride??(row?resolveAnnotations(row,rows,{dos,hideRangeComments,labels,snapshot:file?undefined:snapshotOverride??s.snapshot??undefined}):[]);
 return <>{entries.map(entry=><div key={entry.id} className={"assembly-annotation"+(entry.labelType==='PROC'?' annotation-procedure':entry.labelType==='COMMENT'?' annotation-comment':'')+(entry.origin==='reference'?' annotation-reference':'')+(entry.target?' annotation-target':'')} onMouseEnter={e=>{if(!entry.description)return;keep();const rect=e.currentTarget.getBoundingClientRect();setHover({text:[entry.name,entry.title,entry.description,entry.origin==='reference'?'Источник: '+entry.source:''].filter(Boolean).join('\n'),left:Math.max(8,Math.min(rect.left,window.innerWidth-Math.min(600,window.innerWidth-16)-8)),top:Math.max(8,Math.min(rect.bottom+6,window.innerHeight*.35))});}} onMouseLeave={hide} onFocus={e=>{if(!entry.description)return;keep();const r=e.currentTarget.getBoundingClientRect();setHover({text:[entry.name,entry.title,entry.description,entry.origin==='reference'?'Источник: '+entry.source:''].filter(Boolean).join('\n'),left:Math.max(8,Math.min(r.left,window.innerWidth-608)),top:Math.max(8,Math.min(r.bottom+6,window.innerHeight*.35))});}} onBlur={()=>setHover(null)} tabIndex={entry.description?0:undefined} >
 {entry.name&&<><strong>{entry.name}</strong>{entry.description?' — ':''}</>}{entry.origin==='project'?(entry.title||entry.description):entry.description}
 </div>)}{hover&&createPortal(<div role="tooltip" className="assembly-full-comment" style={{left:hover.left,top:hover.top}} onMouseEnter={keep} onMouseLeave={hide} onWheel={e=>e.stopPropagation()}>{hover.text}</div>,document.body)}</>;
}
