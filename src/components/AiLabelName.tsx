import {queuedAi} from '../state/aiTasks';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {t as tr} from '../i18n';
import {store,updateProject} from '../state/debugger';
import {sameScope,scopeMatches} from '../backend/memoryScope';
import {assemblyContext} from '../backend/assembly-context';
import {researchIndex,researchListing} from '../backend/research';
import {findProcedureEnd} from '../backend/procedure-end';
import {hex} from '../backend/disassemble';
import type {Label} from '../backend/types';
export function AiLabelName({label,close}:{label:Label;close:()=>void}){
 const [names,setNames]=useState<{name:string;reason:string}[]>([]),[choice,setChoice]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(true);
 const origin=useRef({project:store.get().project?.id,session:store.get().session});
 useEffect(()=>{let live=true;
 async function load(){try{
  const s=store.get(),snapshot=s.snapshot,labels=s.project?.labels||[];
  let context=JSON.stringify({label,existingNames:labels.filter(l=>l.id!==label.id&&sameScope(l.memoryScope,label.memoryScope)).map(l=>l.name)});
  if(snapshot&&label.space==='cpu'&&scopeMatches(label.memoryScope,label.address,snapshot)){
   const active=labels.filter(l=>scopeMatches(l.memoryScope,l.address,snapshot));
   const end=label.extentUnknown?findProcedureEnd(snapshot.cpu,label.address,active)?.end??label.address+63:label.end;
   const rows=researchListing(snapshot.cpu,label.address,researchIndex(active),1200,Math.min(65535,end));
   context+='\n'+assemblyContext(rows,active,snapshot);
   if(rows.at(-1)&&rows.at(-1)!.address+rows.at(-1)!.size-1<end)context+='\nПоказана только начальная часть большого блока.';
  }else if(snapshot&&label.space==='vram')context+='\nБайты VRAM: '+snapshot.vram.slice(label.address,Math.min(label.end+1,label.address+256)).map(x=>hex(x,2)).join(' ');
  else context+='\nКод этой памяти недоступен в текущем отображении. Используй только известные описания.';
  const result=await queuedAi('Название метки',()=>window.desktop!.suggestLabelNames(context));
  if(live){setNames(result.names);setChoice(result.names[0].name);}
 }catch(e){if(live)setError(String(e));}finally{if(live)setBusy(false);}}
 void load();return()=>{live=false;};
 },[label.id]);
 function save(){const s=store.get(),current=s.project?.labels.find(l=>l.id===label.id);
  if(s.project?.id!==origin.current.project||s.session!==origin.current.session||!current||current.name!==label.name){setError('Метка или сеанс изменились. Откройте подбор имени заново.');return;}
  if(s.project!.labels.some(l=>l.id!==label.id&&l.space===label.space&&sameScope(l.memoryScope,label.memoryScope)&&l.name===choice)){setError('Такое имя уже занято другой меткой. Выберите другое.');return;}
  updateProject({labels:s.project!.labels.map(l=>l.id===label.id?{...l,name:choice}:l)});close();
 }
 return createPortal(<div className="modal-shade" onWheel={e=>e.stopPropagation()}><section className="settings-dialog selection-dialog" role="dialog" aria-modal="true" aria-label={tr('ИИ название')}><h2>{tr('ИИ название')}</h2><p>{label.name} · ${hex(label.address)}–${hex(label.end)} · {label.type}</p>{busy?<p>{tr('Подбор названий…')}</p>:names.map(item=><label key={item.name} style={{display:'flex',gap:10,marginBottom:14}}><input type="radio" name="ai-label-name" checked={choice===item.name} onChange={()=>setChoice(item.name)} style={{width:'auto'}}/><span><strong>{item.name}</strong><br/>{item.reason}</span></label>)}{error&&<p role="alert">{error}</p>}<div className="panel-tools"><button disabled={busy||!choice} onClick={save}>{tr('Сохранить')}</button><button onClick={close}>{tr('Отмена')}</button></div></section></div>,document.body);
}
