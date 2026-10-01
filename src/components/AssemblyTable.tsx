import {Fragment,type MouseEvent} from 'react';
import {Sparkles,LoaderCircle} from 'lucide-react';
import {hex} from '../backend/disassemble';
import {resolveSymbol,symbolizeInstruction} from '../backend/library';
import {labelTitle,labelDescription} from '../backend/labelText';
import {researchIndex,type ResearchRow} from '../backend/research';
import type {Label,Snapshot} from '../backend/types';
import {t as tr} from '../i18n';
import {MSXHeader} from './MSXHeader';
import {LabelDescription} from './LabelDescription';
import {StandardReference} from './StandardReference';
export interface AssemblyTableProps {
 rows:ResearchRow[];labels:Label[];snapshot?:Snapshot;selectedAddress?:number;selectedRows:number[];
 reference?:{address:number;kind:'branch'|'memory'}|null;incomingSources?:Set<number>;pcAddress?:number;
 operands:'symbols'|'addresses';analyzing:number|null;
 onChoose:(row:ResearchRow,event:MouseEvent)=>void;onContext:(row:ResearchRow,event:MouseEvent)=>void;
 onHover?:(row:ResearchRow|null)=>void;onEdit:(row:ResearchRow,label?:Label)=>void;
 onBreakpoint:(row:ResearchRow)=>void;hasBreakpoint:(row:ResearchRow)=>boolean;
 onGo:(target:number)=>void;onAnalyze?:(target:number)=>void|Promise<void>;canAnalyze?:(target:number)=>boolean;dosForRow?:(row:ResearchRow)=>boolean;
}
/** Shared annotated assembler rows for CPU and physical-memory views. */
export function AssemblyTable({rows,labels,snapshot,selectedAddress,selectedRows,reference,incomingSources,pcAddress,operands,analyzing,onChoose,onContext,onHover,onEdit,onBreakpoint,hasBreakpoint,onGo,onAnalyze,canAnalyze,dosForRow}:AssemblyTableProps){
 const index=researchIndex(labels);
 const opcodeCharacters=Math.max(2,...rows.filter(r=>r.kind==='code').map(r=>r.bytes.length*3-1));
 return <table className="debug-table code-table" onMouseDown={e=>{if(e.shiftKey||e.metaKey||e.ctrlKey)e.preventDefault();}}><colgroup><col style={{width:'calc(2ch + 14px)'}}/><col style={{width:'calc(4ch + 14px)'}}/><col style={{width:`calc(${opcodeCharacters}ch + 14px)`}}/><col/><col/></colgroup><tbody>{rows.map(r=>{
  if(r.block?.type==='DATA MSXHEADER'&&r.size===16)return <tr key={r.address} onContextMenu={e=>onContext(r,e)}><td>{hex(r.address)}</td><td colSpan={4}><MSXHeader bytes={r.bytes} address={r.address} onGo={onGo}/></td></tr>;
  const symbol=r.kind==='code'?symbolizeInstruction(r,labels,snapshot):undefined;const referenced=reference&&reference.address>=r.address&&reference.address<r.address+r.size;const bp=hasBreakpoint(r);const target=r.target===undefined?undefined:index.symbolAt(r.target);const rowNames=r.labels.filter(l=>l.address===r.address&&l.type.toUpperCase()!=='COMMENT');
  const startDescriptions=r.labels.filter(l=>l.address===r.address&&['PROC','AREA'].includes(l.type.toUpperCase())&&(labelTitle(l)||labelDescription(l)).trim()).sort((a,b)=>Number(b.type==='AREA')-Number(a.type==='AREA'));
  const described=r.kind==='code'&&index.containing(r.address).some(l=>!!l.comment?.trim());
  return <Fragment key={r.address}>{startDescriptions.length>0&&<tr onContextMenu={e=>onContext(r,e)} className="assembly-block-description-row" onClick={e=>onChoose(r,e)}><td/><td colSpan={4}>{startDescriptions.map(l=><div key={l.id}><div className={'assembly-block-badge '+(l.type==='AREA'?'block-area':'block-procedure')} onDoubleClick={()=>onEdit(r,l)}><LabelDescription label={l}/></div></div>)}</td></tr>}{rowNames.length>0&&<tr onContextMenu={e=>onContext(r,e)} className={"assembly-label-row "+(selectedRows.includes(r.address)?'multi-selected-row ':'')+(selectedAddress!==undefined&&selectedAddress>=r.address&&selectedAddress<r.address+r.size?'selected-row':'')} onClick={e=>onChoose(r,e)}><td/><td colSpan={4}>{rowNames.map(l=><div className="assembly-label" key={l.id} title={'$'+hex(l.address)} onDoubleClick={()=>onEdit(r,l)}>{l.name}:</div>)}</td></tr>}<tr onContextMenu={e=>onContext(r,e)} data-address={r.address} data-row-kind={r.kind} onMouseEnter={()=>onHover?.(r)} onMouseLeave={()=>onHover?.(null)} className={`${selectedRows.includes(r.address)?'multi-selected-row':''} ${referenced?'reference-target':''} ${incomingSources?.has(r.address)?'reference-source':''} ${selectedAddress!==undefined&&selectedAddress>=r.address&&selectedAddress<r.address+r.size?'selected-row':''} ${pcAddress===r.address?'pc-row':''} ${r.kind==='data'?'data-row':''}`} onClick={e=>onChoose(r,e)}>
   <td><button disabled={r.kind==='data'} aria-label={tr("Breakpoint ")+hex(r.address)} onClick={e=>{e.stopPropagation();onBreakpoint(r);}} className={bp?'breakpoint-dot':''}>{bp?'●':'·'}</button></td><td onDoubleClick={()=>onEdit(r,rowNames[0])} title={tr("Двойной клик — редактировать метку")}><span className="instruction-address">{referenced&&<span className="reference-arrow" title={tr("Referenced by hovered or selected instruction")}>{reference?.kind==='branch'?'↪':'◇'}</span>}{hex(r.address)}</span></td><td className="instruction-bytes" title={r.bytes.map(b=>hex(b,2)).join(' ')}>{r.bytes.map(b=>hex(b,2)).join(' ')}</td>
   <td className={described?'assembly-described':undefined} title={[described?tr('Входит в область с описанием'):undefined,r.text,symbol?.name,symbol?.description,symbol?.source,target?.comment,r.note].filter(Boolean).join(' · ')}><span className="assembly-command-layout"><span className="assembly-command-code">{operands==='symbols'&&symbol?<>{symbol.before}<span className={"assembly-symbol "+(symbol.source==='Project'?'assembly-symbol-project':'assembly-symbol-library')}>{symbol.name}</span>{symbol.after}</>:r.text}{r.target!==undefined&&<button className="branch-target" title={'$'+hex(r.target)+(target?' · '+target.name:'')+(target?.comment?' · '+target.comment:'')} aria-label={tr("Jump to ")+hex(r.target)} onClick={e=>{e.stopPropagation();onGo(r.target!);}}> ↗</button>}{onAnalyze&&r.kind==='code'&&r.target!==undefined&&(canAnalyze?.(r.target)??true)&&!resolveSymbol(r.target,'cpu',labels,snapshot)&&!labels.some(l=>l.address===r.target&&l.type!=='COMMENT'&&l.name.trim())&&<button className="assembly-target-ai" disabled={analyzing!==null} title={tr('Найти процедуру, проанализировать ИИ и сохранить')} aria-label={tr('Распознать процедуру ИИ')+' $'+hex(r.target)} onClick={e=>{e.stopPropagation();void onAnalyze?.(r.target!);}}>{analyzing===r.target?<LoaderCircle size={12} className="spider-ai-busy"/>:<Sparkles size={12}/>}</button>}</span>{r.ascii&&<span className="data-ascii"> {r.ascii}</span>}{r.kind==='boundary'&&<span className="boundary-warning">{" "}{tr("⚠ boundary")}</span>}</span></td>
   <td className="selection-anchor assembly-description"><StandardReference labels={labels} hideRangeComments row={{...r,labels:r.labels.filter(l=>!startDescriptions.some(d=>d.id===l.id))}} rows={rows} dos={dosForRow?.(r)??false} snapshotOverride={snapshot}/></td>
  </tr></Fragment>;
 })}</tbody></table>;
}
