import {useMemo,useState,useRef,useLayoutEffect,useId} from 'react';
import {ArrowUpRight,Minus,Plus,Scan,Maximize2,MousePointer2} from 'lucide-react';
import {useDebugger,select} from '../state/debugger';
import {useOpenView} from '../state/panelActions';
import {usePanelSetting} from '../state/panelSettings';
import {callSpider,type SpiderNode} from '../backend/callSpider';
import {hex} from '../backend/disassemble';
import {t as tr} from '../i18n';
export function CallSpiderPanel({onExpand}:{onExpand:()=>void}){
 const s=useDebugger(),open=useOpenView(),viewport=useRef<HTMLDivElement>(null);
 const [follow,setFollow]=usePanelSetting('followSelection',true),[center,setCenter]=usePanelSetting('centerAddress',s.selected),[zoom,setZoom]=useState(.85),[limit,setLimit]=useState(24);
 const pan=useRef<{pointer:number;x:number;y:number;left:number;top:number}|null>(null);
 const [dragging,setDragging]=useState(false);
 const marker=useId().replaceAll(':','');
 const address=follow&&s.space==='cpu'?s.selected:center;
 // Refresh intentionally; changes to the emulated RAM should not constantly move the diagram.
 const [refresh,setRefresh]=useState(0);
 const mapping=JSON.stringify([s.snapshot?.pages,s.snapshot?.memorySlots?.columns.map(c=>[c.id,c.activePages,c.banks])]);
 const graph=useMemo(()=>s.snapshot?callSpider(s.snapshot.cpu,s.project?.labels||[],address,s.snapshot,limit):null,[s.project?.labels,s.session,address,limit,refresh,mapping,!!s.snapshot]);
 const height=Math.max(350,Math.max(...[-2,-1,1,2].map(layer=>graph?.nodes.filter(n=>n.layer===layer).length||0))*94+90),width=1400;
 const layout=useMemo(()=>{
  const positions=new Map<string,{x:number;y:number}>();
  for(const layer of [-2,-1,0,1,2]){const nodes=graph?.nodes.filter(n=>n.layer===layer)||[];nodes.forEach((n,i)=>positions.set(n.id,{x:30+(layer+2)*280,y:height*(i+1)/(nodes.length+1)-37}));}
  return positions;
 },[graph,height]);
 useLayoutEffect(()=>{
  const scroll=viewport.current;if(!scroll)return;
  function revealCenter(){scroll!.scrollLeft=Math.max(0,700*zoom-scroll!.clientWidth/2);scroll!.scrollTop=Math.max(0,height*zoom/2-scroll!.clientHeight/2);}
  revealCenter();
  // Docked panels receive their final size after mounting and can be resized later.
  const observer=new ResizeObserver(revealCenter);observer.observe(scroll);
  return ()=>observer.disconnect();
 },[graph?.root.address,zoom,height]);
 function focus(node:SpiderNode){setCenter(node.address);select(node.address);}
 function go(node:SpiderNode){select(node.address);window.dispatchEvent(new CustomEvent('msxlab:panel-popup',{detail:''}));open('disassembler',{fixedAddress:node.address,followPC:false});window.dispatchEvent(new CustomEvent('msxlab:assembly-entry',{detail:{address:node.address}}));}
 if(!graph)return <p className="panel-message">{tr('Загрузите проект для просмотра дерева вызовов.')}</p>;
 return <><div className="panel-tools spider-tools"><button aria-pressed={follow} title={tr('Следовать за выбранной командой')} onClick={()=>{setCenter(address);setFollow(!follow);}}><MousePointer2 size={16}/>{tr('Следовать')}</button><span>{tr('Глубина: 2 ← процедура → 2')}</span><button title={tr('Обновить по текущей памяти')} onClick={()=>setRefresh(v=>v+1)}><Scan size={16}/></button><button aria-label={tr('Уменьшить')} onClick={()=>setZoom(z=>Math.max(.15,z-.1))}><Minus size={16}/></button><span>{Math.round(zoom*100)}%</span><button aria-label={tr('Увеличить')} onClick={()=>setZoom(z=>Math.min(1.5,z+.1))}><Plus size={16}/></button><button title={tr('Показать всё дерево')} onClick={()=>setZoom(Math.max(.15,Math.min(1,((viewport.current?.clientWidth||1000)-20)/width,((viewport.current?.clientHeight||600)-20)/height)))}><Scan size={16}/>{tr('Вместить')}</button><button title={tr('Открыть в большом окне')} onClick={onExpand}><Maximize2 size={16}/></button></div>
 <div className="spider-summary"><strong>{graph.root.name}</strong><span>${hex(graph.root.address)}</span><span>{tr('Слева — кто вызывает · справа — кого вызывает')}</span></div>
 <div className={'call-spider-scroll'+(dragging?' spider-dragging':'')} ref={viewport} title={tr('Перетащите фон мышью, чтобы передвинуть карту')}
 onPointerDown={event=>{if(event.button!==0||(event.target as HTMLElement).closest('button'))return;const scroll=event.currentTarget;pan.current={pointer:event.pointerId,x:event.clientX,y:event.clientY,left:scroll.scrollLeft,top:scroll.scrollTop};scroll.setPointerCapture(event.pointerId);setDragging(true);event.preventDefault();}}
 onPointerMove={event=>{const start=pan.current;if(!start||start.pointer!==event.pointerId)return;event.currentTarget.scrollLeft=start.left+start.x-event.clientX;event.currentTarget.scrollTop=start.top+start.y-event.clientY;}}
 onPointerUp={event=>{if(pan.current?.pointer===event.pointerId){pan.current=null;setDragging(false);event.currentTarget.releasePointerCapture(event.pointerId);}}}
 onPointerCancel={()=>{pan.current=null;setDragging(false);}}><div style={{width:width*zoom,height:height*zoom,position:'relative'}}><div className="call-spider-canvas" style={{width,height,transform:`scale(${zoom})`}}>
 <svg width={width} height={height} aria-hidden="true"><defs><marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker></defs>{graph.edges.map((edge,i)=>{const from=layout.get(edge.from)!,to=layout.get(edge.to)!,x1=from.x+220,y1=from.y+37,x2=to.x,y2=to.y+37;return <path key={i} className={edge.candidate?'spider-candidate-edge':''} d={`M ${x1} ${y1} C ${x1+45} ${y1}, ${x2-45} ${y2}, ${x2} ${y2}`} markerEnd={`url(#${marker})`}><title>{edge.sites.map(a=>'$'+hex(a)).join(', ')}</title></path>;})}</svg>
 {[-2,-1,0,1,2].map(layer=><div key={layer} className="spider-layer-title" style={{left:30+(layer+2)*280}}>{tr(layer===0?'Текущая процедура':layer<0?'Вызывают':'Вызывает')}{layer!==0?' · '+Math.abs(layer):''}</div>)}
 {graph.nodes.map(node=>{const p=layout.get(node.id)!;const connected=graph.edges.filter(e=>e.from===node.id||e.to===node.id);return <div key={node.id} className={'spider-node '+(node.layer===0?'spider-root':node.layer<0?'spider-caller':'spider-callee')+(node.siteOnly?' spider-candidate':'')} style={{left:p.x,top:p.y}}><button className="spider-node-main" title={[node.name,node.title,node.description,tr('Нажмите, чтобы сделать центром дерева')].filter(Boolean).join('\n')} onClick={()=>focus(node)} onDoubleClick={()=>go(node)}><strong>{node.name}</strong><span>{node.title||node.description}</span><code>${hex(node.address)}{node.siteOnly?' · '+tr('место вызова'):''}</code></button><button className="spider-node-go" title={tr('Открыть в ассемблере')+' · '+connected.flatMap(e=>e.sites).map(a=>'$'+hex(a)).join(', ')} aria-label={tr('Открыть в ассемблере')+' '+node.name} onClick={()=>go(node)}><ArrowUpRight size={16}/></button></div>;})}
 </div></div></div><div className="spider-footer">{graph.edges.some(e=>e.candidate)&&<span>{tr('Пунктир — найденный вызов вне размеченной процедуры.')}</span>}{!graph.edges.length&&<span>{tr('Прямые вызовы не найдены.')}</span>}{graph.omitted>0&&<button onClick={()=>setLimit(n=>n+24)}>{tr('Показать больше связей')} · {graph.omitted}</button>}</div></>;
}
