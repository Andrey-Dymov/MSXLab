import {useEffect,useMemo,useState} from 'react';
import type {DemoNode} from '../backend/demoCallGraph';
import type {Project,Snapshot} from '../backend/types';
import {graphBlockListing} from '../backend/graphBlockListing';
import {labelDescription,labelTitle} from '../backend/labelText';
import {hex,instructionReference} from '../backend/disassemble';
import {scopeMatches} from '../backend/memoryScope';
import {toggleBreakpoint} from '../state/debugger';
import {AssemblyTable} from './AssemblyTable';
import {t as tr} from '../i18n';

export interface GraphBlockPreviewProps {
 node:DemoNode;project:Project;snapshot:Snapshot;
 onGo:(address:number)=>void;onAnalyze?:(address:number)=>void|Promise<void>;analyzing?:number|null;
}

export function GraphBlockPreview({node,project,snapshot,onGo,onAnalyze,analyzing=null}:GraphBlockPreviewProps){
 const listing=useMemo(()=>graphBlockListing(node,project,snapshot),[node,project.labels,snapshot]);
 const [selected,setSelected]=useState(node.address),[hovered,setHovered]=useState<number|null>(null);
 useEffect(()=>{setSelected(node.address);setHovered(null);},[node.id,node.address,node.labelId]);
 const current=listing.rows.find(r=>r.address===(hovered??selected));
 const reference=current?.kind==='code'?instructionReference(current,snapshot.registers):null;
 const incomingSources=new Set(listing.rows.filter(r=>r.target===selected).map(r=>r.address));
 const title=listing.label?labelTitle(listing.label):node.title;
 const description=listing.label?labelDescription(listing.label):'';
 return <section className="graph-block-preview" data-block-start={listing.start} data-block-end={listing.end} onWheel={e=>e.stopPropagation()} onMouseDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}>
  <div className="procedure-context graph-block-preview-header"><div><strong>{listing.label?.type??node.type??(node.kind==='data'?'DATA':'PROC')} · {listing.label?.name||node.name}</strong>{' '}<span>${hex(listing.start)}–${hex(listing.end)} · {listing.end-listing.start+1} {tr('bytes')}</span></div>{title&&<p className="graph-block-preview-title">{title}</p>}{description&&description!==title&&<p>{description}</p>}{listing.estimated&&<small>{tr('Граница блока пока не определена: показан ограниченный фрагмент.')}</small>}</div>
  <div className="data-scroll assembly-scroll graph-block-preview-scroll"><AssemblyTable rows={listing.rows} labels={listing.labels} snapshot={snapshot} selectedAddress={selected} selectedRows={[]} reference={reference} incomingSources={incomingSources} pcAddress={snapshot.registers.PC} operands="symbols" analyzing={analyzing} onChoose={row=>setSelected(row.address)} onContext={(_row,event)=>event.preventDefault()} onHover={row=>setHovered(row?.address??null)} onEdit={row=>onGo(row.address)} onBreakpoint={row=>{
   const existing=project.breakpoints.find(b=>b.address===row.address&&scopeMatches(b.memoryScope,row.address,snapshot));
   toggleBreakpoint(row.address,existing?existing.memoryScope:node.memoryScope);
  }} hasBreakpoint={row=>project.breakpoints.some(b=>b.enabled&&b.address===row.address&&scopeMatches(b.memoryScope,row.address,snapshot))} onGo={onGo} onAnalyze={onAnalyze} dosForRow={row=>project.kind==='dos'&&snapshot.pages.some(p=>row.address>=p.start&&row.address<=p.end&&/ram/i.test(p.format))}/></div>
 </section>;
}
