import {createPortal} from 'react-dom';
import {useState} from 'react';
import {saveGraphModule,moduleColors} from '../backend/modules';
import type {GeneralGraph} from '../backend/generalCallGraph';
import {useDebugger,updateProject} from '../state/debugger';
export function SaveGraphModule({graph,group,close}:{graph:GeneralGraph;group:number;close:()=>void}){
 const state=useDebugger(),[name,setName]=useState(graph.groupNames[group].replace(/^Без модуля · /,'')),[description,setDescription]=useState(''),[color,setColor]=useState(moduleColors[group%moduleColors.length]);
 const members=graph.nodes.filter(n=>n.group===group);
 return createPortal(<div className="modal-shade"><form role="dialog" aria-label="Сохранить предполагаемый модуль" className="settings-dialog module-manager" onSubmit={e=>{e.preventDefault();if(!state.project||!name.trim())return;updateProject(saveGraphModule(graph,group,state.project.labels,state.project.modules||[],{id:crypto.randomUUID(),name:name.trim(),description,descriptionKind:description.trim()?'algorithm':'grouping',color,origin:'graph',section:members[0]?.section}));close();}}><h2>Сохранить как модуль</h2><p>{members.length} узлов. Неописанные адреса сохранятся в составе модуля без создания вымышленных меток.</p><label>Название модуля<input aria-label="Название нового модуля" value={name} onChange={e=>setName(e.target.value)} required/></label><label>Описание<textarea aria-label="Описание нового модуля" value={description} onChange={e=>setDescription(e.target.value)}/></label><label>Цвет<input aria-label="Цвет нового модуля" type="color" value={color} onChange={e=>setColor(e.target.value)}/></label><ul className="module-member-preview">{members.map(n=><li key={n.id}>{n.kind==='data'?'Данные':'Код'} · ${n.address.toString(16).toUpperCase()} · {n.named?n.name:'Без имени'}</li>)}</ul><button type="submit">Сохранить модуль</button><button type="button" onClick={close}>Отмена</button></form></div>,document.body);
}
