import {useMemo,useState,useRef,useLayoutEffect,useEffect,useId} from 'react';
import {Sparkles,LoaderCircle,ArrowUpRight,Minus,Plus,Scan,Maximize2,MousePointer2,History,ChevronLeft,ChevronRight} from 'lucide-react';
import {useDebugger,select} from '../state/debugger';
import {useOpenView} from '../state/panelActions';
import {usePanelSetting} from '../state/panelSettings';
import {useProcedureAnalysis} from '../state/useProcedureAnalysis';
import {callSpider,type SpiderNode,type SpiderExpansion} from '../backend/callSpider';
import {labelSections,type LabelSection} from '../backend/labelSections';
import {hex,decode} from '../backend/disassemble';
import {t as tr} from '../i18n';
const sectionCaptions:Record<LabelSection,string>={bios:'BIOS',basic:'BASIC',disk:'DOS',program:'Программа',system:'Сист. переменные',hardware:'Порты',other:'Прочее'};
const emptyExpansions:SpiderExpansion[]=[];
type HistoryEntry={address:number;name:string;zoom:number;left:number;top:number};
export function CallSpiderPanel({onExpand}:{onExpand:()=>void}){
 const {analyzing,activeAddresses,error:analysisError,analyze}=useProcedureAnalysis();
 const s=useDebugger(),open=useOpenView(),viewport=useRef<HTMLDivElement>(null);
 const [follow,setFollow]=usePanelSetting('followSelection',true),[center,setCenter]=usePanelSetting('centerAddress',s.selected),[zoom,setZoom]=useState(.85),[limit,setLimit]=useState(24);
 const historyList=useRef<HTMLDivElement>(null);
 const pan=useRef<{pointer:number;x:number;y:number;left:number;top:number}|null>(null);
 const [dragging,setDragging]=useState(false);
 const [history,setHistory]=useState<HistoryEntry[]>([]),[historyIndex,setHistoryIndex]=useState(-1);
 const historyRef=useRef<{entries:HistoryEntry[];index:number;project?:string}>({entries:[],index:-1});
 const persistence=useRef<{timer?:ReturnType<typeof setTimeout>;key?:string;value?:string}>({});
 function flushHistory(){const pending=persistence.current;if(pending.timer)clearTimeout(pending.timer);pending.timer=undefined;if(pending.key&&pending.value){void window.desktop?.savePreference?.(pending.key,pending.value).catch(()=>{});pending.key=undefined;pending.value=undefined;}}
 function persistHistory(){const state=historyRef.current;if(!state.project)return;const key='msxlab.call-spider-history.'+state.project,value=JSON.stringify({entries:state.entries,index:state.index});try{localStorage.setItem(key,value);}catch{}const pending=persistence.current;if(pending.key&&pending.key!==key)flushHistory();if(pending.timer)clearTimeout(pending.timer);pending.key=key;pending.value=value;pending.timer=setTimeout(flushHistory,200);}
 useEffect(()=>{window.addEventListener('pagehide',flushHistory);return()=>{window.removeEventListener('pagehide',flushHistory);flushHistory();};},[]);
 const restoredView=useRef<HistoryEntry|null>(null);
 const marker=useId().replaceAll(':','');
 const address=follow&&s.space==='cpu'?s.selected:center;
 // Refresh intentionally; changes to the emulated RAM should not constantly move the diagram.
 const [refresh,setRefresh]=useState(0);
 const [expansions,setExpansions]=useState<Record<string,SpiderExpansion[]>>({});
 const expansionKey=`${s.project?.id}:${s.session}:${address}`;
 const requested=expansions[expansionKey]||emptyExpansions;
 const revealBranch=useRef<{nodeId:string;screenX:number;screenY:number;direction:'in'|'out'}|null>(null);
 useEffect(()=>setExpansions({}),[s.project?.id,s.session]);
 const mapping=JSON.stringify([s.snapshot?.pages,s.snapshot?.memorySlots?.columns.map(c=>[c.id,c.activePages,c.banks])]);
 const graph=useMemo(()=>s.snapshot?callSpider(s.snapshot.cpu,s.project?.labels||[],address,s.snapshot,limit,requested):null,[s.project?.labels,s.session,address,limit,refresh,mapping,!!s.snapshot,requested]);
 const layers=useMemo(()=>{const min=Math.min(-2,...(graph?.nodes.map(n=>n.layer)||[])),max=Math.max(2,...(graph?.nodes.map(n=>n.layer)||[]));return Array.from({length:max-min+1},(_,i)=>min+i);},[graph]);
 const minLayer=layers[0];
 const height=Math.max(350,Math.max(...layers.map(layer=>graph?.nodes.filter(n=>n.layer===layer).length||0))*94+90),width=layers.length*280;
 const layout=useMemo(()=>{
  const positions=new Map<string,{x:number;y:number}>();
  for(const layer of layers){const nodes=graph?.nodes.filter(n=>n.layer===layer)||[];nodes.forEach((n,i)=>positions.set(n.id,{x:30+(layer-minLayer)*280,y:height/2+(i-(nodes.length-1)/2)*94-37}));}
  return positions;
 },[graph,height,layers,minLayer]);
 function unfold(node:SpiderNode,direction:'in'|'out'){
  if(graph?.expanded.includes(node.id))return;
  const scroll=viewport.current,p=layout.get(node.id);
  if(scroll&&p)revealBranch.current={nodeId:node.id,screenX:p.x*zoom-scroll.scrollLeft,screenY:p.y*zoom-scroll.scrollTop,direction};
  setExpansions(previous=>({...previous,[expansionKey]:[...(previous[expansionKey]||[]),{nodeId:node.id,direction}]}));
 }
 useLayoutEffect(()=>{
  function edgeCommands(sites:number[],kind:string){return [...new Set(sites.map(site=>{const match=/^(CALL|JP|JR|DJNZ|RST)(?:\s+(NZ|Z|NC|C|PO|PE|P|M),)?/.exec(decode(s.snapshot!.cpu,site).text);return match?match[1]+(match[2]?','+match[2]:''):kind.toUpperCase();}))];}
 if(!graph)return;
  const state=historyRef.current;
  if(state.project!==s.project?.id){
   flushHistory();state.entries=[];state.index=-1;state.project=s.project?.id;restoredView.current=null;
   try{const saved=JSON.parse(localStorage.getItem('msxlab.call-spider-history.'+state.project)||'null');
    if(Array.isArray(saved?.entries)){state.entries=saved.entries.filter((entry:HistoryEntry)=>Number.isInteger(entry?.address)&&entry.address>=0&&entry.address<=65535&&typeof entry.name==='string'&&Number.isFinite(entry.zoom)&&entry.zoom>=.15&&entry.zoom<=1.5&&Number.isFinite(entry.left)&&entry.left>=0&&Number.isFinite(entry.top)&&entry.top>=0).slice(-50);state.index=state.entries.length-1;
     const entry=state.entries[state.index];if(entry){restoredView.current={...entry};setZoom(entry.zoom);setCenter(entry.address);select(entry.address);setHistory([...state.entries]);setHistoryIndex(state.index);persistHistory();if(historyList.current)historyList.current.scrollTop=0;return;}
    }
   }catch{}
  }
  if(state.entries[state.index]?.address!==graph.root.address){
   restoredView.current=null;
   state.entries=[...state.entries.slice(0,state.index+1),{address:graph.root.address,name:graph.root.name,zoom,left:0,top:0}].slice(-50);
   state.index=state.entries.length-1;
  }
  setHistory([...state.entries]);setHistoryIndex(state.index);persistHistory();
 },[graph?.root.address,s.project?.id]);
 useLayoutEffect(()=>{
  const scroll=viewport.current;if(!scroll)return;
  function revealCenter(){if(restoredView.current){scroll!.scrollLeft=restoredView.current.left;scroll!.scrollTop=restoredView.current.top;return;}scroll!.scrollLeft=Math.max(0,((layout.get(graph!.root.id)?.x??590)+110)*zoom-scroll!.clientWidth/2);scroll!.scrollTop=Math.max(0,height*zoom/2-scroll!.clientHeight/2);}
  const branch=revealBranch.current,p=branch&&layout.get(branch.nodeId);
  if(branch&&p){
   revealBranch.current=null;
   scroll.scrollLeft=Math.max(0,p.x*zoom-branch.screenX);scroll.scrollTop=Math.max(0,p.y*zoom-branch.screenY);
   const node=graph?.nodes.find(n=>n.id===branch.nodeId),nextLayer=node?node.layer+(branch.direction==='in'?-1:1):undefined;
   const connectedIds=new Set(graph?.edges.filter(e=>branch.direction==='in'?e.to===branch.nodeId:e.from===branch.nodeId).map(e=>branch.direction==='in'?e.from:e.to));
   const next=graph?.nodes.find(n=>n.layer===nextLayer&&connectedIds.has(n.id));const child=next&&layout.get(next.id);
   if(child){const left=(child.x-16)*zoom,right=(child.x+236)*zoom;if(left<scroll.scrollLeft)scroll.scrollLeft=Math.max(0,left);else if(right>scroll.scrollLeft+scroll.clientWidth)scroll.scrollLeft=right-scroll.clientWidth;}
   restoredView.current={address:graph!.root.address,name:graph!.root.name,zoom,left:scroll.scrollLeft,top:scroll.scrollTop};
   rememberView();
  }else revealCenter();
  // Docked panels receive their final size after mounting and can be resized later.
  const observer=new ResizeObserver(revealCenter);observer.observe(scroll);
  return ()=>observer.disconnect();
 },[graph?.root.address,zoom,height,width,layout]);
 useLayoutEffect(()=>{if(historyList.current)historyList.current.scrollTop=0;},[history.at(-1)?.address]);
 function rememberView(){const entry=historyRef.current.entries[historyRef.current.index],scroll=viewport.current;if(entry&&scroll){entry.zoom=zoom;entry.left=scroll.scrollLeft;entry.top=scroll.scrollTop;persistHistory();}}
 function visit(index:number){rememberView();const state=historyRef.current,entry=state.entries[index];if(!entry)return;state.index=index;persistHistory();restoredView.current={...entry};setHistoryIndex(index);setZoom(entry.zoom);setCenter(entry.address);select(entry.address);}
 function focus(node:SpiderNode){rememberView();restoredView.current=null;setCenter(node.address);select(node.address);}
 function go(node:SpiderNode){select(node.address);window.dispatchEvent(new CustomEvent('msxlab:panel-popup',{detail:''}));open('disassembler',{fixedAddress:node.address,followPC:false});window.dispatchEvent(new CustomEvent('msxlab:assembly-entry',{detail:{address:node.address}}));}
 function edgeCommands(sites:number[],kind:string){return [...new Set(sites.map(site=>{const match=/^(CALL|JP|JR|DJNZ|RST)(?:\s+(NZ|Z|NC|C|PO|PE|P|M),)?/.exec(decode(s.snapshot!.cpu,site).text);return match?match[1]+(match[2]?','+match[2]:''):kind.toUpperCase();}))];}
 if(!graph)return <p className="panel-message">{tr('Загрузите проект для просмотра дерева вызовов.')}</p>;
 return <>{analysisError&&<p role="alert" className="panel-message">{analysisError}</p>}{analyzing!==null&&<p role="status" className="panel-message">{tr('Анализ процедуры ИИ…')} ${hex(analyzing)}</p>}<div className="panel-tools spider-tools"><button aria-pressed={follow} title={tr('Следовать за выбранной командой')} onClick={()=>{setCenter(address);setFollow(!follow);}}><MousePointer2 size={16}/>{tr('Следовать')}</button><span>{tr('Глубина: 2 ← процедура → 2')}{requested.length>0?' · '+tr('Раскрыто вручную')+': '+graph?.expanded.length:''}</span><button title={tr('Обновить по текущей памяти')} onClick={()=>setRefresh(v=>v+1)}><Scan size={16}/></button><button aria-label={tr('Уменьшить')} onClick={()=>{restoredView.current=null;setZoom(z=>Math.max(.15,z-.1));}}><Minus size={16}/></button><span>{Math.round(zoom*100)}%</span><button aria-label={tr('Увеличить')} onClick={()=>{restoredView.current=null;setZoom(z=>Math.min(1.5,z+.1));}}><Plus size={16}/></button><button title={tr('Показать всё дерево')} onClick={()=>setZoom(Math.max(.15,Math.min(1,((viewport.current?.clientWidth||1000)-20)/width,((viewport.current?.clientHeight||600)-20)/height)))}><Scan size={16}/>{tr('Вместить')}</button><button title={tr('Открыть в большом окне')} onClick={onExpand}><Maximize2 size={16}/></button></div>
 <div className="spider-summary"><strong>{graph.root.name}</strong><span>${hex(graph.root.address)}</span><span>{tr('Слева — кто вызывает · справа — кого вызывает')}</span></div>
 <div className="spider-workspace"><aside className="spider-history" aria-label={tr('История процедур')}><header><History size={14}/><span>{tr('История')}</span><button aria-label={tr('Назад')} disabled={historyIndex<=0} onClick={()=>visit(historyIndex-1)}><ChevronLeft size={14}/></button><button aria-label={tr('Вперёд')} disabled={historyIndex>=history.length-1} onClick={()=>visit(historyIndex+1)}><ChevronRight size={14}/></button></header><div ref={historyList}>{history.map((_,displayIndex)=>{const index=history.length-1-displayIndex,entry=history[index];return <button key={index} aria-current={index===historyIndex?'step':undefined} title={entry.name+' · $'+hex(entry.address)} onClick={()=>visit(index)}><code>${hex(entry.address)}</code><span>{entry.name}</span></button>;})}</div></aside>
 <div className={'call-spider-scroll' +(dragging?' spider-dragging':'')} ref={viewport} onScroll={rememberView} title={tr('Перетащите фон мышью, чтобы передвинуть карту')}
 onPointerDown={event=>{if(event.button!==0||(event.target as HTMLElement).closest('button'))return;const scroll=event.currentTarget;pan.current={pointer:event.pointerId,x:event.clientX,y:event.clientY,left:scroll.scrollLeft,top:scroll.scrollTop};scroll.setPointerCapture(event.pointerId);setDragging(true);event.preventDefault();}}
 onPointerMove={event=>{const start=pan.current;if(!start||start.pointer!==event.pointerId)return;event.currentTarget.scrollLeft=start.left+start.x-event.clientX;event.currentTarget.scrollTop=start.top+start.y-event.clientY;}}
 onPointerUp={event=>{if(pan.current?.pointer===event.pointerId){pan.current=null;setDragging(false);event.currentTarget.releasePointerCapture(event.pointerId);}}}
 onPointerCancel={()=>{pan.current=null;setDragging(false);}}><div style={{width:width*zoom,height:height*zoom,position:'relative'}}><div className="call-spider-canvas" style={{width,height,transform:`scale(${zoom})`}}>
 <svg width={width} height={height} aria-label={tr("Команды связей")}><defs>{(['call','jp','jr'] as const).map(kind=><marker key={kind} id={marker+'-'+kind} className={'spider-edge-'+kind} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker>)}</defs>{graph.edges.map((edge,i)=>{const from=layout.get(edge.from)!,to=layout.get(edge.to)!,x1=from.x+220,y1=from.y+37,x2=to.x,y2=to.y+37,parallel=graph.edges.filter(e=>e.from===edge.from&&e.to===edge.to),curve=(parallel.indexOf(edge)-(parallel.length-1)/2)*40;return <g key={i} className={'spider-edge-'+edge.kind}><path className={'spider-edge-'+edge.kind+(edge.candidate?' spider-candidate-edge':'')} d={`M ${x1} ${y1} C ${x1+45} ${y1+curve}, ${x2-45} ${y2+curve}, ${x2} ${y2}`} markerEnd={`url(#${marker}-${edge.kind})`}><title>{edge.kind.toUpperCase()+' · '}{edge.sites.map(a=>'$'+hex(a)).join(', ')}</title></path><text className="spider-edge-label" x={(x1+x2)/2} y={(y1+y2)/2+curve*.75-5} textAnchor="middle">{edgeCommands(edge.sites,edge.kind).map((command,j,commands)=><tspan key={command} x={(x1+x2)/2} dy={j===0?-(commands.length-1)*12:12}>{command}</tspan>)}</text></g>;})}</svg>
 {layers.map(layer=><div key={layer} className="spider-layer-title" style={{left:30+(layer-minLayer)*280}}>{tr(layer===0?'Текущая процедура':layer<0?'Вызывают':'Вызывает')}{layer!==0?' · '+Math.abs(layer):''}</div>)}
 {graph.nodes.map(node=>{const p=layout.get(node.id)!;const connected=graph.edges.filter(e=>e.from===node.id||e.to===node.id);return <div key={node.id} className={'spider-node '+(node.layer===0?'spider-root':node.layer<0?'spider-caller':'spider-callee')+(node.siteOnly?' spider-candidate':'')} data-node-id={node.id} data-layer={node.layer} style={{left:p.x,top:p.y}}>{Math.abs(node.layer)>=2&&<button className={'spider-node-connector '+(node.layer<0?'spider-connector-in':'spider-connector-out')} disabled={graph.expanded.includes(node.id)} aria-expanded={graph.expanded.includes(node.id)} aria-label={tr(node.layer<0?'Раскрыть родителей':'Раскрыть потомков')+' $'+hex(node.address)} title={graph.expanded.includes(node.id)?tr(graph.edges.some(e=>node.layer<0?e.to===node.id:e.from===node.id)?'Следующий уровень раскрыт':'Следующих связей не найдено'):tr(node.layer<0?'Найти ещё один уровень источников для этого узла':'Найти ещё один уровень переходов для этого узла')} onClick={()=>unfold(node,node.layer<0?'in':'out')}><Plus size={14}/></button>}<button className="spider-node-main" title={[node.name,node.title,node.description,tr('Нажмите, чтобы сделать центром дерева')].filter(Boolean).join('\n')} onClick={()=>focus(node)} onDoubleClick={()=>go(node)}><strong>{node.name}</strong><span>{node.title||node.description}</span><div className="spider-node-address"><code>${hex(node.address)}</code><span className="spider-section-badge" title={tr(labelSections.find(section=>section.id===node.section)!.name)}>{tr(sectionCaptions[node.section])}</span>{node.siteOnly&&<small title={tr('место перехода')}>↗</small>}</div></button><div className="spider-node-actions">{!node.named&&<button className="spider-node-ai" disabled={activeAddresses.has(node.address)} title={tr('Найти процедуру, проанализировать ИИ и сохранить')} aria-label={tr('Распознать процедуру ИИ')+' $'+hex(node.address)} onClick={()=>void analyze(node.address)}>{activeAddresses.has(node.address)?<LoaderCircle size={16} className="spider-ai-busy"/>:<Sparkles size={16}/>}</button>}<button className="spider-node-go" title={tr('Открыть в ассемблере')+' · '+connected.flatMap(e=>e.sites).map(a=>'$'+hex(a)).join(', ')} aria-label={tr('Открыть в ассемблере')+' '+node.name} onClick={()=>go(node)}><ArrowUpRight size={16}/></button></div></div>;})}
 </div></div></div></div><div className="spider-footer"><span className="spider-legend"><span className="spider-edge-call">● CALL / RST</span><span className="spider-edge-jp">● JP</span><span className="spider-edge-jr">● JR / DJNZ</span></span>{graph.edges.some(e=>e.candidate)&&<span>{tr('Пунктир — найденный вызов или переход вне размеченной процедуры.')}</span>}{!graph.edges.length&&<span>{tr('Прямые вызовы и переходы не найдены.')}</span>}{graph.omitted>0&&<button onClick={()=>setLimit(n=>n+24)}>{tr('Показать больше связей')} · {graph.omitted}</button>}</div></>;
}
