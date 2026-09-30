import {groupLabels} from '../backend/labelSections';
import {labelTitle,labelTooltip,labelDescription} from '../backend/labelText';
import {LabelTypeIcon} from './LabelTypeIcon';
import {LabelContextMenu} from './LabelContextMenu';
import {AiLabelName} from './AiLabelName';
import {createPortal} from 'react-dom';
import {t as tr} from '../i18n';
import {labelTypeCaption} from '../backend/research';
import {scopeCaption} from '../backend/memoryScope';
import {Sparkles,SquarePen,ChevronRight,ChevronDown} from 'lucide-react';
import {SymbolLibrary} from './SymbolLibrary';
import {watchAddress,pinWatch} from '../backend/watchActions';
import {LabelTransfer} from './LabelTransfer';
import {useOpenView} from '../state/panelActions';
import {labelView} from '../backend/labelView';
import {Fragment,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useDebugger,select,updateProject,store} from '../state/debugger';
import {usePanelSetting} from '../state/panelSettings';
import {hex} from '../backend/disassemble';
import type {Label} from '../backend/types';
import {LabelEditor} from './LabelEditor';
export function LabelsPanel({patterns=false}:{patterns?:boolean}){
 const listRef=useRef<HTMLDivElement>(null);
 const [initialReveal]=usePanelSetting<string|null>('revealLabelId',null);
 const [revealed,setRevealed]=useState<string|null>(null),[revealRequest,setRevealRequest]=useState(0);
 const [rowMenu,setRowMenu]=useState<{label:Label;x:number;y:number}|null>(null);
 const [renaming,setRenaming]=useState<Label|null>(null);
 const [deleting,setDeleting]=useState<Label|null>(null);
 const [transfer,setTransfer]=useState(false);const s=useDebugger();const openView=useOpenView();const [filter,setFilter]=useState(''),[editing,setEditing]=useState<Label|null>(null),[limit,setLimit]=useState(150);
 const [collapsed,setCollapsed]=usePanelSetting<string[]>('labelCollapsedSections',[]);
 const [category,setCategory]=usePanelSetting('labelCategory',patterns?'DATA':'ALL');const [context,setContext]=usePanelSetting('labelContext',false);
 useEffect(()=>{setRowMenu(null);setRenaming(null);setEditing(null);setDeleting(null);setTransfer(false);setLimit(150);},[s.project?.id]);
 useEffect(()=>{
  if(patterns)return;
  function reveal(id:string){const project=store.get().project;const label=project?.labels.find(l=>l.id===id);if(!label)return;setFilter('');setCategory('ALL');setContext(false);setCollapsed([]);setLimit(Math.max(150,project?.labels.length||0));setRevealed(id);setRevealRequest(n=>n+1);}
  const event=(e:Event)=>reveal((e as CustomEvent<string>).detail);
  window.addEventListener('msxlab:reveal-label',event);if(initialReveal)reveal(initialReveal);
  return()=>window.removeEventListener('msxlab:reveal-label',event);
 },[s.project?.id,initialReveal,patterns]);
 useLayoutEffect(()=>{if(!revealed)return;const list=listRef.current,row=list?.querySelector<HTMLElement>(`[data-label-id="${CSS.escape(revealed)}"]`);if(!list||!row)return;const view=list.getBoundingClientRect(),rect=row.getBoundingClientRect();if(rect.top<view.top||rect.bottom>view.bottom)list.scrollTop+=rect.top-view.top-(list.clientHeight-row.offsetHeight)/2;},[revealRequest,limit,collapsed]);
 const labels=(s.project?.labels||[]).filter(l=>(category==='ALL'||l.type===category||(category==='DATA'&&l.type.startsWith('DATA')))&&(!context||(l.space===s.space&&l.address<=s.selected&&l.end>=s.selected))&&(`${l.name} ${labelTitle(l)} ${labelDescription(l)} ${hex(l.address)} ${hex(l.end)}`).toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>a.address-b.address||a.end-b.end||a.name.localeCompare(b.name));
 const groups=groupLabels(labels,s.snapshot);
 return <>{rowMenu&&<LabelContextMenu {...rowMenu} close={()=>setRowMenu(null)} edit={setEditing} rename={setRenaming} remove={setDeleting} open={openView}/>} {renaming&&<AiLabelName label={renaming} close={()=>setRenaming(null)}/>} {deleting&&createPortal(<div className="modal-shade" onClick={()=>setDeleting(null)}><section className="settings-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-label-title" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape')setDeleting(null);if(e.key==='Tab'){const buttons=Array.from(e.currentTarget.querySelectorAll('button'));const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}}><h2 id="delete-label-title">{tr("Удалить метку?")}</h2><p><strong>{deleting.name}</strong> · ${hex(deleting.address)}–${hex(deleting.end)}</p><p>{deleting.memoryScope?scopeCaption(deleting.memoryScope):deleting.space.toUpperCase()}</p><div className="panel-tools"><button autoFocus onClick={()=>setDeleting(null)}>{tr("Отмена")}</button><button onClick={()=>{if(!s.project)return;updateProject({labels:s.project.labels.filter(l=>l.id!==deleting.id)});if(editing?.id===deleting.id)setRenaming(null);setEditing(null);setDeleting(null);}}>{tr("Удалить")}</button></div></section></div>,document.body)}<SymbolLibrary/><div className="panel-tools"><input placeholder={tr("Filter labels…")} value={filter} onChange={e=>{setFilter(e.target.value);setLimit(150);}}/><select aria-label={tr("Label category")} value={category} onChange={e=>{setCategory(e.target.value);setLimit(150);}}>{['ALL','SCREEN','MUSIC','PROC','DATA','COMMENT','AREA','LABEL'].map(c=><option key={c} value={c}>{localizedTypeCaption(c)}</option>)}</select><button aria-label={tr("Add label")} onClick={()=>setEditing({id:crypto.randomUUID(),name:'',address:s.selected,end:s.selected,space:s.space,type:category==='ALL'?'LABEL':category,comment:''})}>+</button><span>{labels.length}</span><button onClick={()=>setTransfer(!transfer)}>{tr("Import / export")}</button><label><input type="checkbox" checked={context} onChange={e=>setContext(e.target.checked)}/>{tr("At selection")}</label></div>
 {transfer&&<LabelTransfer key={s.project?.id} close={()=>setTransfer(false)}/>}
 {editing&&<LabelEditor key={editing.id} label={editing} close={()=>setEditing(null)}/>}
 <div className="data-scroll" ref={listRef}><table className="debug-table"><thead><tr><th className="label-type-icon-cell" aria-label={tr("Тип")}/><th>{tr("Start / end")}</th><th>{tr("Name / description")}</th><th>{tr("Type / bytes")}</th><th/></tr></thead><tbody>{groups.map(group=><Fragment key={group.id}><tr className="label-section-row"><td colSpan={5}><button aria-expanded={!collapsed.includes(group.id)} onClick={()=>setCollapsed(collapsed.includes(group.id)?collapsed.filter(id=>id!==group.id):[...collapsed,group.id])}>{collapsed.includes(group.id)?<ChevronRight size={14}/>:<ChevronDown size={14}/>}<strong>{tr(group.name)}</strong><span>{group.labels.length}</span></button></td></tr>{!collapsed.includes(group.id)&&group.labels.slice(0,limit).map(l=><tr key={l.id} data-label-id={l.id} onContextMenu={e=>{e.preventDefault();e.stopPropagation();setRowMenu({label:l,x:e.clientX,y:e.clientY});}} className={(s.selected>=l.address&&s.selected<=l.end&&s.space===l.space?'selected-row ':'')+(revealed===l.id?'label-revealed-row':'')} onClick={()=>{select(l.address,l.space);if(l.space==='cpu')window.dispatchEvent(new CustomEvent('msxlab:label-entry',{detail:l}));}} title={labelTooltip(l)}><td className="label-type-icon-cell"><LabelTypeIcon type={l.type}/></td><td>{hex(l.address)}<small className="label-detail">{hex(l.end)} · {l.memoryScope?scopeCaption(l.memoryScope):l.space.toUpperCase()}</small></td><td>{l.name}{labelTitle(l)&&<small className="label-detail label-description">{labelTitle(l)}</small>}</td><td>{l.type}<small className="label-detail">{l.end-l.address+1}{" "}{tr("bytes")}</small></td><td>{!l.memoryScope&&l.type.startsWith('DATA')&&l.space!=='rom'&&<><button aria-label={tr("Watch writes to ")+l.name} title={tr("Stop when this data block is written")} onClick={e=>{e.stopPropagation();watchAddress(l.address,l.space,l.end);}}>W</button>{l.space==='cpu'&&<button aria-label={tr("Pin watch ")+l.name} title={tr("Add value to Watches")} onClick={e=>{e.stopPropagation();pinWatch(l.address);}}>☆</button>}</>}<button aria-label={tr("Open block ")+l.name} title={tr("Open a separate view for this block")} onClick={e=>{e.stopPropagation();const view=labelView(l);openView(view.kind,view.preferences);}}>↗</button><button title={tr("ИИ название")} aria-label={tr("ИИ название")+" "+l.name} onClick={e=>{e.stopPropagation();setRenaming(l);}}><Sparkles size={16} aria-hidden="true"/></button><button aria-label={tr("Edit ")+l.name} onClick={e=>{e.stopPropagation();setEditing(l);}}><SquarePen size={16}/></button><button aria-label={tr("Delete ")+l.name} onClick={e=>{e.stopPropagation();setDeleting(l);}}>×</button></td></tr>)}{!collapsed.includes(group.id)&&group.labels.length>limit&&<tr><td colSpan={5}><button onClick={()=>setLimit(limit+150)}>{tr("Show more")}</button></td></tr>}</Fragment>)}</tbody></table></div></>;
}

function localizedTypeCaption(value:string){const caption=labelTypeCaption(value),split=caption.indexOf(' — ');return split<0?caption:caption.slice(0,split+3)+tr(caption.slice(split+3));}
