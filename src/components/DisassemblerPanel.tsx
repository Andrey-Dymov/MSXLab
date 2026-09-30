import {useProcedureAnalysis} from '../state/useProcedureAnalysis';
import {applyDataLabels} from '../backend/data-labels';
import {dataContext} from '../backend/data-context';
import {DataTypeAnalysis} from './DataTypeAnalysis';
import {AiLabelName} from './AiLabelName';
import {AssemblyRowMenu} from './AssemblyRowMenu';
import {labelTitle,labelDescription} from '../backend/labelText';
import {LabelDescription} from './LabelDescription';
import {findProcedureEnd} from '../backend/procedure-end';
import {t as tr} from '../i18n';
import {StandardReference} from './StandardReference';
import {t,useLanguage} from '../i18n';
import {MSXHeader} from './MSXHeader';
import {scopeMatches,sameScope} from '../backend/memoryScope';
import {createPortal} from 'react-dom';
import {MemoryScope,MemorySourcePicker} from './PhysicalMemoryPanel';
import {ProgramMap} from './ProgramMap';
import {SelectionActions} from './SelectionActions';
import {Sparkles,LoaderCircle,Network,ScanLine,Settings,Map,MousePointer2,Crosshair,List,Tags,Play,ChevronRight,ArrowUp,ArrowDown,ChevronsUp,SquarePen,PanelTop} from 'lucide-react';
import {resolveSymbol,symbolizeInstruction} from '../backend/library';
import {useOpenView} from '../state/panelActions';
import {labelView} from '../backend/labelView';
import {Fragment,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {useDebugger,select,command,toggleBreakpoint,store,updateProject} from '../state/debugger';
import {usePanelSetting} from '../state/panelSettings';
import {hex,disassemble,instructionReference} from '../backend/disassemble';
import {researchIndex,researchListing,type ResearchRow} from '../backend/research';
import {AddressBar} from './DebugPanels';
import {LabelEditor} from './LabelEditor';
import type {Label} from '../backend/types';
function DisassemblerPanelCPU(){useLanguage();
 const {analyzing,error:procedureAnalysisError,analyze}=useProcedureAnalysis();
 const [settingsAnchor,setSettingsAnchor]=useState<{left:number;top:number}|null>(null);
 useEffect(()=>{if(!settingsAnchor)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setSettingsAnchor(null);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[settingsAnchor]);
 const [dataAnalysis,setDataAnalysis]=useState<{input:ReturnType<typeof dataContext>;project:string;session:number;memoryScope?:Label['memoryScope']}|null>(null);
 const [hoveredAddress,setHoveredAddress]=useState<number|null>(null);
 const [rowMenu,setRowMenu]=useState<{row:ResearchRow;x:number;y:number}|null>(null);
 const [mapOpen,setMapOpen]=useState(false);
 const s=useDebugger();const reference=s.hoverReference!==undefined?s.hoverReference:s.reference;
 useEffect(()=>()=>store.set({hoverReference:undefined}),[]);const openView=useOpenView();const [follow,setFollow]=usePanelSetting('followPC',false);const [fixed,setFixed]=usePanelSetting<number|null>('fixedAddress',null);
 const [operands,setOperands]=usePanelSetting<'symbols'|'addresses'>('operandDisplay','symbols');
 const [mode,setMode]=usePanelSetting<'annotated'|'code'|'procedure'>('listingMode','annotated');const [limit,setLimit]=useState(300);const [editing,setEditing]=useState<Label|null>(null);const [renaming,setRenaming]=useState<Label|null>(null);
 const [buffer,setBuffer]=useState<{origin:number;chunks:{start:number;end:number}[]}|null>(null);
 const preserveScroll=useRef<{address:number;top:number;step:number}|null>(null);
 const [selectionEnd,setSelectionEnd]=useState<number|null>(null),[endMessage,setEndMessage]=useState('');
 const [selectedRows,setSelectedRows]=useState<number[]>([]);const rangeAnchor=useRef<number|null>(null);
 const ownSelection=useRef<number|null>(null),[selectionAddress,setSelectionAddress]=useState(s.selected);
 const loadedRows=useRef<ResearchRow[]>([]);
 useEffect(()=>{if(ownSelection.current===s.selected&&s.space==='cpu'){ownSelection.current=null;return;}ownSelection.current=null;setSelectedRows([]);rangeAnchor.current=null;if(s.space==='cpu'){
  setFollow(false);
  if(!loadedRows.current.some(r=>s.selected>=r.address&&s.selected<r.address+r.size)){setBuffer(null);setSelectionEnd(null);setFixed(null);setSelectionAddress(s.selected);}
 }},[s.selected,s.space,s.session]);
 const address=follow?s.snapshot?.registers.PC??s.selected:fixed??selectionAddress;
 const visibleLabels=(s.project?.labels||[]).filter(l=>scopeMatches(l.memoryScope,l.address,s.snapshot));const index=researchIndex(visibleLabels);const proc=index.procedureAt(address),data=index.dataAt(address),block=mode==='procedure'?proc||data:data||proc;
 useEffect(()=>{setLimit(300);},[proc?.id,s.project?.id]);
 useEffect(()=>{setEditing(null);},[s.project?.id]);
 useEffect(()=>{if(mode==='procedure'&&s.space==='cpu'){if(proc&&s.selected>=proc.address&&s.selected<=proc.end)setLimit(n=>Math.max(n,s.selected-proc.address+1));else setMode('annotated');}},[s.selected,s.space,mode,proc?.id]);
 const rows=useMemo<ResearchRow[]>(()=>{
  if(!s.snapshot)return [];
  if(buffer?.origin===address&&selectionEnd===null)return buffer.chunks.flatMap(chunk=>researchListing(s.snapshot!.cpu,chunk.start,index,4096,chunk.end));
  if(mode==='code')return disassemble(s.snapshot.cpu,address,selectionEnd===null?512:4096).filter(r=>r.address<Math.min(65536,Math.max((Math.floor(address/512)+1)*512,selectionEnd===null?0:selectionEnd+513))).map(r=>({...r,kind:'code',labels:index.labelsIn(r.address,r.address+r.size)}));
  if(mode==='procedure'&&!proc)return [];
  return researchListing(s.snapshot.cpu,mode==='procedure'?proc!.address:address,index,mode==='procedure'?limit:selectionEnd===null?512:4096,mode==='procedure'?proc!.end:65535).filter(r=>mode==='procedure'||r.address<Math.min(65536,Math.max((Math.floor(address/512)+1)*512,selectionEnd===null?0:selectionEnd+513)));
 },[s.snapshot,address,index,mode,proc,limit,selectionEnd,buffer]);
 const opcodeCharacters=Math.max(2,...rows.filter(r=>r.kind==='code').map(r=>r.bytes.length*3-1));
 loadedRows.current=rows;
 const incomingAddress=rows.find(r=>r.address<=(hoveredAddress??s.selected)&&(hoveredAddress??s.selected)<r.address+r.size)?.address;
 const incomingSources=new Set(incomingAddress===undefined||s.space!=='cpu'?[]:rows.filter(r=>r.kind==='code'&&r.target===incomingAddress&&/^(JP|JR|DJNZ|CALL|RST)\b/.test(r.text)).map(r=>r.address));
 const [revealRequest,setRevealRequest]=useState(0);
 const scrollRef=useRef<HTMLDivElement>(null),scrollLanding=useRef<'top'|'bottom'|null>(null);
 useEffect(()=>{const jump=(event:Event)=>{const target=(event as CustomEvent<{address:number}>).detail.address;if(!Number.isInteger(target))return;setFollow(false);setRevealRequest(n=>n+1);if(!loadedRows.current.some(r=>target>=r.address&&target<r.address+r.size)){setBuffer(null);setSelectionEnd(null);setFixed(null);setSelectionAddress(target);}setSelectedRows([]);rangeAnchor.current=null;};window.addEventListener('msxlab:assembly-entry',jump);return()=>window.removeEventListener('msxlab:assembly-entry',jump);},[setFollow,setFixed]);
 useLayoutEffect(()=>{const saved=preserveScroll.current,node=scrollRef.current;if(!saved||!node)return;const row=node.querySelector<HTMLElement>(`tr[data-address="${saved.address}"]`);if(row)node.scrollTop+=row.getBoundingClientRect().top-saved.top+saved.step;preserveScroll.current=null;},[buffer]);
 const wheelState=useRef({time:0,locked:false,total:0,direction:0});
 useLayoutEffect(()=>{const node=scrollRef.current;if(node&&scrollLanding.current){node.scrollTop=scrollLanding.current==='bottom'?node.scrollHeight:0;scrollLanding.current=null;}},[address,limit,mode]);
 useLayoutEffect(()=>{
  if(s.space!=='cpu')return;const viewport=scrollRef.current;
  const row=rows.find(r=>s.selected>=r.address&&s.selected<r.address+r.size);
  const element=row&&viewport?.querySelector<HTMLElement>(`tr[data-address="${row.address}"]`);
  if(!viewport||!element)return;
  const bounds=viewport.getBoundingClientRect(),rect=element.getBoundingClientRect();
  const top=bounds.top+viewport.clientTop,bottom=top+viewport.clientHeight;
  if(rect.top<top)viewport.scrollTop+=rect.top-top;
  else if(rect.bottom>bottom)viewport.scrollTop+=rect.height>viewport.clientHeight?rect.top-top:rect.bottom-bottom;
 },[s.selected,s.space,address,limit,mode,revealRequest]);
 function edgeWheel(event:React.WheelEvent<HTMLDivElement>){
  if(event.ctrlKey||event.metaKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY||!rows.length)return;
  const state=wheelState.current,now=performance.now(),direction=Math.sign(event.deltaY),node=event.currentTarget;
  if(now-state.time>200||state.direction!==direction){state.locked=false;state.total=0;}
  state.time=now;state.direction=direction;
  const edge=direction<0?node.scrollTop<=1:node.scrollTop+node.clientHeight>=node.scrollHeight-1;
  if(!edge){state.total=0;return;}if(state.locked)return;
  state.total+=Math.abs(event.deltaY)*(event.deltaMode===1?16:event.deltaMode===2?node.clientHeight:1);
  if(state.total<45)return;
  state.locked=true;state.total=0;
  const first=rows[0],last=rows.at(-1)!;
  const chunks=buffer?.origin===address?buffer.chunks:[{start:first.address,end:last.address+last.size-1}];
  const visible=Array.from(node.querySelectorAll<HTMLElement>('tr[data-address]')).find(el=>el.getBoundingClientRect().bottom>node.getBoundingClientRect().top);
  if(!visible)return;
  let nextChunks:{start:number;end:number}[];
  if(direction<0){
   const end=chunks[0].start-1;if(end<0)return;
   const start=Math.max(0,(Math.ceil(chunks[0].start/512)-1)*512);
   nextChunks=[{start,end},...chunks].slice(0,2);
  }else{
   const start=chunks.at(-1)!.end+1;if(start>=65536)return;
   const extra=researchListing(s.snapshot!.cpu,start,index,512,Math.min(65535,start+511));if(!extra.length)return;
   nextChunks=[...chunks,{start,end:extra.at(-1)!.address+extra.at(-1)!.size-1}].slice(-2);
  }
  preserveScroll.current={address:Number(visible.dataset.address),top:visible.getBoundingClientRect().top,step:direction*24};
  setSelectionEnd(null);setFollow(false);if(mode==='procedure')setMode('annotated');setBuffer({origin:address,chunks:nextChunks});
 }
 const chosenRows=rows.filter(r=>selectedRows.includes(r.address));
 const sections=index.all.filter(l=>/^(PROC|AREA|SECTION|SCREEN|MUSIC|DATA(?:\s.*)?)$/i.test(l.type));
 const section=sections.filter(l=>l.address<=address&&l.end>=address).sort((a,b)=>(a.end-a.address)-(b.end-b.address))[0];
 const anchor=section?.address??address,previousSection=sections.filter(l=>l.address<anchor).at(-1),nextSection=sections.find(l=>l.address>anchor);
 function goSection(l:Label){if(mode==='procedure'&&l.type.toUpperCase()!=='PROC')setMode('annotated');go(l.address);}
 function go(n:number){setEndMessage('');setSelectedRows([]);rangeAnchor.current=null;ownSelection.current=null;setFollow(false);setRevealRequest(v=>v+1);if(!rows.some(r=>n>=r.address&&n<r.address+r.size)){setBuffer(null);setSelectionEnd(null);setSelectionAddress(n);setFixed(null);}select(n);}
 function selectProcedure(){
  setBuffer(null);  if(!s.snapshot)return;const start=rows.find(r=>r.address<=s.selected&&r.address+r.size>s.selected)?.address??s.selected;
  const range=findProcedureEnd(s.snapshot.cpu,start,visibleLabels);
  if(!range){setEndMessage('Конец не найден: переходы неоднозначны или достигнут предел поиска.');return;}
  const chosen=researchListing(s.snapshot.cpu,range.start,index,4096,range.end);
  setFollow(false);setSelectionEnd(range.end);setSelectedRows(chosen.map(r=>r.address));rangeAnchor.current=start;setEndMessage('Выделено до $'+hex(range.end));
 }
 function chooseRow(r:ResearchRow,event:React.MouseEvent){
  const primary=rows.find(x=>s.selected>=x.address&&s.selected<x.address+x.size)?.address;
  let next:number[],main=r.address;
  if(event.shiftKey){const anchor=rangeAnchor.current??primary??r.address;const a=rows.findIndex(x=>x.address===anchor),b=rows.indexOf(r);const range=a<0?[r.address]:rows.slice(Math.min(a,b),Math.max(a,b)+1).map(x=>x.address);next=event.metaKey||event.ctrlKey?[...new Set([...selectedRows,...range])]:range;rangeAnchor.current=anchor;}
  else if(event.metaKey||event.ctrlKey){const old=selectedRows.length?selectedRows:primary===undefined?[]:[primary];next=old.includes(r.address)?old.filter(a=>a!==r.address):[...old,r.address];if(!next.length)next=[r.address];if(!next.includes(main))main=next.at(-1)!;rangeAnchor.current=main;}
  else{next=[r.address];rangeAnchor.current=r.address;}
  setSelectedRows(next);if(s.selected!==main||s.space!=='cpu')ownSelection.current=main;select(main);const active=rows.find(x=>x.address===main);store.set({reference:active?.kind==='code'?instructionReference(active,s.snapshot?.registers):null});
 }
 const renameLabel=rowMenu?visibleLabels.find(l=>l.space==='cpu'&&l.address===rowMenu.row.address&&l.type!=='COMMENT'&&l.name.trim()):undefined;
 const menuLabel=rowMenu?visibleLabels.filter(l=>l.space==='cpu'&&l.address<=rowMenu.row.address&&l.end>=rowMenu.row.address).sort((a,b)=>Number(b.address===rowMenu.row.address)-Number(a.address===rowMenu.row.address)||(a.end-a.address)-(b.end-b.address)).at(0):undefined;
 function rowContext(row:ResearchRow,e:React.MouseEvent){e.preventDefault();e.stopPropagation();setRowMenu({row,x:e.clientX,y:e.clientY});}
 return <>{procedureAnalysisError&&<p role="alert" className="panel-message">{procedureAnalysisError}</p>}{analyzing!==null&&<p role="status" className="panel-message">{tr('Анализ процедуры ИИ…')} ${hex(analyzing)}</p>}{renaming&&<AiLabelName label={renaming} close={()=>setRenaming(null)}/>} {dataAnalysis&&<DataTypeAnalysis input={dataAnalysis.input} close={()=>setDataAnalysis(null)} apply={proposals=>{const current=store.get();if(current.project?.id!==dataAnalysis.project||current.session!==dataAnalysis.session)throw Error('Проект или сеанс изменился. Повторите анализ.');updateProject({labels:applyDataLabels(current.project.labels,proposals,dataAnalysis.memoryScope)});setDataAnalysis(null);}}/>}{rowMenu&&<AssemblyRowMenu rename={renameLabel?()=>setRenaming(renameLabel):undefined} address={rowMenu.row.address} x={rowMenu.x} y={rowMenu.y} close={()=>setRowMenu(null)} analyzeData={s.snapshot&&s.project?()=>setDataAnalysis({input:dataContext(s.snapshot!.cpu,rowMenu.row.address,s.project!.labels,s.snapshot!),memoryScope:visibleLabels.filter(l=>l.space==='cpu'&&l.address===rowMenu.row.address).sort((a,b)=>Number(!!b.memoryScope)-Number(!!a.memoryScope))[0]?.memoryScope,project:s.project!.id,session:s.session}):undefined} showLabel={menuLabel?()=>openView('labels',{revealLabelId:menuLabel.id}):undefined} edit={()=>{const row=rowMenu.row;setEditing(menuLabel?.address===row.address?menuLabel:{id:crypto.randomUUID(),name:'',address:row.address,end:row.address+row.size-1,space:'cpu',type:row.kind==='data'?'DATA':'LABEL',comment:'',memoryScope:(()=>{const c=s.snapshot?.memorySlots?.columns.find(c=>c.activePages.includes(row.address>>>14));return c?{primary:c.primary,secondary:c.secondary,...(c.bankCount?{bank:c.banks?.[row.address>>>14]}:{})}:undefined;})()});}} breakpoint={rowMenu.row.kind==='code'?()=>{const a=rowMenu.row.address,existing=s.project?.breakpoints.find(b=>b.address===a&&scopeMatches(b.memoryScope,a,s.snapshot)),c=s.snapshot?.memorySlots?.columns.find(c=>c.activePages.includes(a>>>14));toggleBreakpoint(a,existing?existing.memoryScope:c?{primary:c.primary,secondary:c.secondary,...(c.bankCount?{bank:c.banks?.[a>>>14]}:{})}:undefined);}:undefined}/>}<SelectionActions scrollContainer={scrollRef} rows={chosenRows} onAddLabel={()=>{const first=chosenRows[0],last=chosenRows.at(-1)!,c=s.snapshot?.memorySlots?.columns.find(c=>c.activePages.includes(first.address>>>14));setEditing({id:crypto.randomUUID(),name:'',type:'DATA',space:'cpu',address:first.address,end:last.address+last.size-1,comment:'',memoryScope:c?{primary:c.primary,secondary:c.secondary,...(c.bankCount?{bank:c.banks?.[first.address>>>14]}:{})}:undefined});}}/><AddressBar value={address} onGo={n=>{setFollow(false);setFixed(n);select(n);}}>
  <MemorySourcePicker assembly/>
  <button title={tr("Выделить до конца процедуры · RET или внешний переход")} aria-label={tr("Выделить до конца процедуры")} disabled={!s.snapshot} onClick={selectProcedure}><ScanLine size={16}/></button>
  <button title={tr("Карта программы")} aria-label={tr("Карта программы")} onClick={()=>setMapOpen(true)}><Map size={16}/></button>
  <button aria-label={tr("Previous described block")} title={previousSection?tr("Предыдущий блок: ")+previousSection.name:tr("Предыдущий участок · $0200")} disabled={!previousSection&&address===0} onClick={()=>previousSection?goSection(previousSection):go(Math.max(0,(Math.ceil(address/512)-1)*512))}><ArrowUp size={16}/></button><button aria-label={tr("Next described block")} title={nextSection?tr("Следующий блок: ")+nextSection.name:tr("Следующий участок · $0200")} disabled={!nextSection&&(!rows.length||rows.at(-1)!.address+rows.at(-1)!.size>=65536)} onClick={()=>nextSection?goSection(nextSection):rows.length&&go(rows.at(-1)!.address+rows.at(-1)!.size)}><ArrowDown size={16}/></button>
  <button title={tr("Выполнить до выбранного адреса")} aria-label={tr("Run to selection")} disabled={!s.snapshot} onClick={()=>command('until',{address:s.selected})}><Play size={16}/></button>
  {mode!=='procedure'&&<button title={tr("Следующая страница")} aria-label={tr("Next page")} disabled={!rows.length||rows.at(-1)!.address+rows.at(-1)!.size>65535} onClick={()=>{const last=rows.at(-1)!;go(last.address+last.size);}}><ChevronRight size={16}/></button>}
 <button title={tr("Связи процедуры")} aria-label={tr("Связи процедуры")} onClick={()=>openView('call-spider',{centerAddress:s.selected,followSelection:true})}><Network size={16}/></button><button aria-label={t("Настройки дизассемблера")} title={t("Настройки дизассемблера")} aria-expanded={!!settingsAnchor} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();setSettingsAnchor(settingsAnchor?null:{left:Math.max(8,Math.min(r.left,window.innerWidth-300)),top:Math.min(r.bottom+4,window.innerHeight-220)});}}><Settings size={16}/></button></AddressBar>
 {settingsAnchor&&createPortal(<><div className="memory-source-dismiss" onClick={()=>setSettingsAnchor(null)}/><div className="assembler-settings" style={settingsAnchor}><strong>{t("Настройки дизассемблера")}</strong>  <button title={tr("Следовать за выбранным адресом")} aria-label={tr("Follow selection")} onClick={()=>{setFollow(false);setFixed(null);setSelectionAddress(s.selected);}}><MousePointer2 size={16}/>{" "}{tr("Следовать за выделением")}</button><button title={t("Следовать за PC")} aria-label={tr("Follow PC")} aria-pressed={follow} onClick={()=>{setFixed(null);setFollow(!follow);if(s.snapshot)select(s.snapshot.registers.PC);}} className={follow?'selected':''}><Crosshair size={16}/>{" "}{tr("Следовать за PC")}</button>
  <label className="compact-tool-select" title={tr("Режим дизассемблера")}><List size={16}/>{" "}{tr("Вид")}{" "}<select aria-label={tr("Listing mode")} value={mode} onChange={e=>setMode(e.target.value as typeof mode)}><option value="annotated">{t("Код + данные")}</option><option value="procedure">{t("Процедура")}</option><option value="code">{t("Код")}</option></select></label>
  <label className="compact-tool-select" title={tr("Показывать имена или адреса")}><Tags size={16}/>{" "}{tr("Операнды")}{" "}<select aria-label={tr("Operand display")} value={operands} onChange={e=>setOperands(e.target.value as typeof operands)}><option value="symbols">{t("Имена")}</option><option value="addresses">{t("Адреса")}</option></select></label>
</div></>,document.body)}
 {endMessage&&<p className="panel-message">{endMessage}</p>}
 {s.project?.researchMismatch&&<div className="project-warning">{tr("Labels belong to another build. Verify the ranges or use Raw Z80.")}</div>}
 {index.containing(s.selected).filter(l=>l.type==='COMMENT'&&!['action','group'].includes(l.aiRole||'')&&l.end>l.address).map(l=><div key={l.id} className="procedure-context"><strong>{tr("Описание блока")}</strong> <span>${hex(l.address)}–${hex(l.end)} · {l.end-l.address+1}{" "}{tr("bytes")}</span><button title={tr("Редактировать описание блока")} onClick={()=>setEditing(l)}><SquarePen size={16}/></button><p>{l.comment}</p></div>)}
 {block&&<div className="procedure-context"><div><strong>{block.type} · {block.name}</strong> <span>${hex(block.address)}–${hex(block.end)} · {block.end-block.address+1}{" "}{tr("bytes · +$")}{hex(address-block.address)}</span><button title={tr("К началу блока")} aria-label={tr("Block start")} onClick={()=>go(block.address)}><ChevronsUp size={16}/></button><button title={tr("Редактировать блок")} aria-label={tr("Edit block")} onClick={()=>setEditing(block)}><SquarePen size={16}/></button><button title={tr("Открыть просмотрщик блока")} aria-label={tr("Open block view")} onClick={()=>{const view=labelView(block);openView(view.kind,view.preferences);}}><PanelTop size={16}/></button></div>{block.comment&&<p>{block.comment}</p>}{data&&proc&&mode!=='procedure'&&<small>{tr("Inside procedure")}{" "}{proc.name} · ${hex(proc.address)}–${hex(proc.end)}</small>}</div>}
 {mapOpen&&<ProgramMap close={()=>setMapOpen(false)} onGo={l=>{if(l.space==='cpu')go(l.address);else{const view=labelView(l);openView(view.kind,view.preferences);}}}/>}
 {editing&&<LabelEditor key={editing.id} label={editing} close={()=>setEditing(null)}/>}
 {mode==='procedure'&&!proc&&<p className="panel-message">{tr("No procedure is defined at this address. Select a PROC label or use Code + data.")}</p>}
 <div ref={scrollRef} className="data-scroll assembly-scroll" onWheel={edgeWheel}><table className="debug-table code-table" onMouseDown={e=>{if(e.shiftKey||e.metaKey||e.ctrlKey)e.preventDefault();}}><colgroup><col style={{width:'calc(2ch + 14px)'}}/><col style={{width:'calc(4ch + 14px)'}}/><col style={{width:`calc(${opcodeCharacters}ch + 14px)`}}/><col/><col/></colgroup><tbody>{rows.map((r,i)=>{
  if(r.block?.type==='DATA MSXHEADER'&&r.size===16)return <tr key={r.address} onContextMenu={e=>rowContext(r,e)}><td>{hex(r.address)}</td><td colSpan={4}><MSXHeader bytes={r.bytes} address={r.address} onGo={go}/></td></tr>;
  const symbol=r.kind==='code'?symbolizeInstruction(r,visibleLabels,s.snapshot||undefined):undefined;const referenced=reference&&reference.address>=r.address&&reference.address<r.address+r.size;const bp=s.project?.breakpoints.some(b=>b.enabled&&b.address===r.address&&scopeMatches(b.memoryScope,r.address,s.snapshot));const target=r.target===undefined?undefined:index.symbolAt(r.target);const rowNames=r.labels.filter(l=>l.address===r.address&&l.type.toUpperCase()!=='COMMENT');
  const startDescriptions=r.labels.filter(l=>l.address===r.address&&['PROC','AREA'].includes(l.type.toUpperCase())&&(labelTitle(l)||labelDescription(l)).trim()).sort((a,b)=>Number(b.type==='AREA')-Number(a.type==='AREA'));
  const described=r.kind==='code'&&index.containing(r.address).some(l=>!!l.comment?.trim());
  return <Fragment key={r.address}>{startDescriptions.length>0&&<tr onContextMenu={e=>rowContext(r,e)} className="assembly-block-description-row" onClick={e=>chooseRow(r,e)}><td/><td colSpan={4}>{startDescriptions.map(l=><div key={l.id}><div className={'assembly-block-badge '+(l.type==='AREA'?'block-area':'block-procedure')} onDoubleClick={()=>setEditing(l)}><LabelDescription label={l}/></div></div>)}</td></tr>}{rowNames.length>0&&<tr onContextMenu={e=>rowContext(r,e)} className={"assembly-label-row "+(selectedRows.includes(r.address)?'multi-selected-row ':'')+(s.selected>=r.address&&s.selected<r.address+r.size?'selected-row':'')} onClick={e=>chooseRow(r,e)}><td/><td colSpan={4}>{rowNames.map(l=><div className="assembly-label" key={l.id} title={'$'+hex(l.address)} onDoubleClick={()=>setEditing(l)}>{l.name}:</div>)}</td></tr>}<tr onContextMenu={e=>rowContext(r,e)} data-address={r.address} data-row-kind={r.kind} onMouseEnter={()=>{setHoveredAddress(r.address);store.set({hoverReference:r.kind==='code'?instructionReference(r,s.snapshot?.registers):null});}} onMouseLeave={()=>{setHoveredAddress(null);store.set({hoverReference:undefined});}} className={`${selectedRows.includes(r.address)?'multi-selected-row':''} ${referenced?'reference-target':''} ${incomingSources.has(r.address)?'reference-source':''} ${s.selected>=r.address&&s.selected<r.address+r.size?'selected-row':''} ${s.snapshot?.registers.PC===r.address?'pc-row':''} ${r.kind==='data'?'data-row':''}`} onClick={e=>chooseRow(r,e)}>
   <td><button disabled={r.kind==='data'} aria-label={tr("Breakpoint ")+hex(r.address)} onClick={e=>{e.stopPropagation();const existing=s.project?.breakpoints.find(b=>b.address===r.address&&scopeMatches(b.memoryScope,r.address,s.snapshot));const c=s.snapshot?.memorySlots?.columns.find(c=>c.activePages.includes(r.address>>>14));toggleBreakpoint(r.address,existing?existing.memoryScope:c?{primary:c.primary,secondary:c.secondary,...(c.bankCount?{bank:c.banks?.[r.address>>>14]}:{})}:undefined);}} className={bp?'breakpoint-dot':''}>{bp?'●':'·'}</button></td><td onDoubleClick={()=>setEditing(rowNames[0]||{id:crypto.randomUUID(),name:'',address:chosenRows.length>1?chosenRows[0].address:r.address,end:chosenRows.length>1?chosenRows.at(-1)!.address+chosenRows.at(-1)!.size-1:r.address+r.size-1,space:'cpu',type:r.kind==='data'?'DATA':'LABEL',comment:'',memoryScope:(()=>{const c=s.snapshot?.memorySlots?.columns.find(c=>c.activePages.includes(r.address>>>14));return c?{primary:c.primary,secondary:c.secondary,...(c.bankCount?{bank:c.banks?.[r.address>>>14]}:{})}:undefined;})()})} title={tr("Двойной клик — редактировать метку")}><span className="instruction-address">{referenced&&<span className="reference-arrow" title={tr("Referenced by hovered or selected instruction")}>{reference?.kind==='branch'?'↪':'◇'}</span>}{hex(r.address)}</span></td><td className="instruction-bytes" title={r.bytes.map(b=>hex(b,2)).join(' ')}>{r.bytes.map(b=>hex(b,2)).join(' ')}</td>
   <td className={described?'assembly-described':undefined} title={[described?tr('Входит в область с описанием'):undefined,r.text,symbol?.name,symbol?.description,symbol?.source,target?.comment,r.note].filter(Boolean).join(' · ')}><span className="assembly-command-layout"><span className="assembly-command-code">{operands==='symbols'&&symbol?<>{symbol.before}<span className={"assembly-symbol "+(symbol.source==='Project'?'assembly-symbol-project':'assembly-symbol-library')}>{symbol.name}</span>{symbol.after}</>:r.text}{r.target!==undefined&&<button className="branch-target" title={'$'+hex(r.target)+(target?' · '+target.name:'')+(target?.comment?' · '+target.comment:'')} aria-label={tr("Jump to ")+hex(r.target)} onClick={e=>{e.stopPropagation();go(r.target!);}}> ↗</button>}{r.kind==='code'&&r.target!==undefined&&!resolveSymbol(r.target,'cpu',visibleLabels,s.snapshot||undefined)&&!visibleLabels.some(l=>l.address===r.target&&l.type!=='COMMENT'&&l.name.trim())&&<button className="assembly-target-ai" disabled={analyzing!==null} title={tr('Найти процедуру, проанализировать ИИ и сохранить')} aria-label={tr('Распознать процедуру ИИ')+' $'+hex(r.target)} onClick={e=>{e.stopPropagation();void analyze(r.target!);}}>{analyzing===r.target?<LoaderCircle size={12} className="spider-ai-busy"/>:<Sparkles size={12}/>}</button>}</span>{r.ascii&&<span className="data-ascii"> {r.ascii}</span>}{r.kind==='boundary'&&<span className="boundary-warning">{" "}{tr("⚠ boundary")}</span>}</span></td>
   <td className="selection-anchor assembly-description"><StandardReference hideRangeComments row={{...r,labels:r.labels.filter(l=>!startDescriptions.some(d=>d.id===l.id))}} rows={rows} dos={s.project?.kind==='dos'&&!!s.snapshot?.pages.some(p=>r.address>=p.start&&r.address<=p.end&&/ram/i.test(p.format))}/></td>
  </tr></Fragment>;
 })}</tbody></table>{mode==='procedure'&&rows.length>0&&rows.at(-1)!.address+rows.at(-1)!.size<=proc!.end&&<button onClick={()=>setLimit(limit+300)}>{tr("Show more of procedure")}</button>}</div></>;
}

export function DisassemblerPanel(){return <MemoryScope kind="assembly"><DisassemblerPanelCPU/></MemoryScope>;}
