import {useEffect,useMemo,useState} from 'react';
import {Play,Download,Tags,Crosshair,Plus,Trash2,LoaderCircle,FileCode2} from 'lucide-react';
import {collectSymbols,generateListing,type ListingResult,type TypedRange} from '../backend/duad/listing-passes.mjs';
import {collectExistingSymbols,collectTypedRanges,mergeGeneratedSymbols} from '../backend/duad-context';
import {scopeMatches} from '../backend/memoryScope';
import type {Snapshot} from '../backend/types';
import {useDebugger,store,command,select,updateProject,flushResearch} from '../state/debugger';
import {usePanelSetting} from '../state/panelSettings';
import {useOpenView} from '../state/panelActions';
import './DuadPanel.css';
const hex=(n:number)=>n.toString(16).toUpperCase().padStart(4,'0');
function address(value:string){const text=value.trim().replace(/^\$|^0x/i,'').replace(/H$/i,'');if(!/^[\da-f]{1,4}$/i.test(text))throw Error('Введите адрес в HEX: от 0000 до FFFF.');return parseInt(text,16);}
interface DataRange {start:string;end:string;type:1|2|3|4}
interface Result {listing:ListingResult;generated:{address:number;name:string}[];warnings:string[];project:string;session:number;snapshot:Snapshot;offset:number;start:number;end:number;presentation:'readable'|'original'|'screen'}
const mapping=(snapshot:Snapshot|null)=>JSON.stringify([snapshot?.pages,snapshot?.memorySlots]);
export function DuadPanel(){
 const s=useDebugger(),openView=useOpenView();
 const proc=s.project?.labels.find(l=>l.type==='PROC'&&l.space==='cpu'&&l.address<=s.selected&&l.end>=s.selected&&scopeMatches(l.memoryScope,l.address,s.snapshot));
 const [initialStart]=usePanelSetting('startAddress',proc?.address??s.selected);
 const initialBlock=s.project?.labels.find(l=>l.type==='PROC'&&l.space==='cpu'&&l.address<=initialStart&&l.end>=initialStart&&scopeMatches(l.memoryScope,l.address,s.snapshot));
 const [initialEnd]=usePanelSetting('endAddress',initialBlock?.end??Math.min(65535,initialStart+255));
 const [start,setStart]=usePanelSetting('duadStart',hex(initialStart)),[end,setEnd]=usePanelSetting('duadEnd',hex(initialEnd));
 const [offset,setOffset]=usePanelSetting('duadOffset','0000');
 const [collect,setCollect]=usePanelSetting('duadCollect',true),[existing,setExisting]=usePanelSetting('duadExisting',true),[immediate,setImmediate]=usePanelSetting('duadImmediate',false),[projectData,setProjectData]=usePanelSetting('duadProjectData',true);
 const [presentation,setPresentation]=usePanelSetting<'readable'|'original'|'screen'>('duadPresentation','readable');
 const [ranges,setRanges]=usePanelSetting<DataRange[]>('duadRanges',[]);
 const [result,setResult]=useState<Result|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState(''),[tab,setTab]=useState<'listing'|'symbols'>('listing'),[filter,setFilter]=useState(''),[limit,setLimit]=useState(500),[external,setExternal]=useState(false);
 useEffect(()=>{setResult(null);setError('');setMessage('');},[s.project?.id,s.session]);
 function current(){const state=store.get();const label=state.project?.labels.find(l=>l.space==='cpu'&&l.type==='PROC'&&l.address<=state.selected&&l.end>=state.selected&&scopeMatches(l.memoryScope,l.address,state.snapshot));setStart(hex(label?.address??state.selected));setEnd(hex(label?.end??Math.min(65535,state.selected+255)));}
 async function run(){
  setError('');setMessage('');setBusy(true);
  const before=store.get();
  try{
   const first=address(start),last=address(end),shift=address(offset);if(first>last)throw Error('Конец диапазона должен быть не меньше начала.');
   if(!before.project)throw Error('Сначала откройте проект.');
   const snap=await command<Snapshot>('snapshot');if(!snap||snap.cpu.length!==65536)throw Error('Память CPU ещё не готова.');
   if(store.get().project?.id!==before.project.id||store.get().session!==before.session)return;
   const memory=new Uint8Array(snap.cpu),warnings:string[]=[],manual:TypedRange[]=ranges.map(r=>{const a=address(r.start),b=address(r.end);if(a>b)throw Error('Проверьте границы блока данных.');return {start:a,end:b,type:r.type};});
   // Shifted memory has a different logical address space: project labels belong to CPU addresses.
   const data=projectData&&shift===0?collectTypedRanges(before.project.labels,snap):{typedRanges:[],warnings:[]};warnings.push(...data.warnings);
   const known=existing&&shift===0?collectExistingSymbols(before.project.labels,snap):{symbols:[],warnings:[]};warnings.push(...known.warnings);
   const options={start:first,end:last,offset:shift,typedRanges:[...manual,...data.typedRanges],symbolRanges:[{start:first,end:last}],sourceMode:presentation!=='screen',symbolizeImmediate16:immediate};
   await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
   const found=collect?collectSymbols(memory,options):null;
   const symbols=new Map<number,{address:number;name:string}>((found?.symbols??[]).map(x=>[x.address,x]));for(const symbol of known.symbols)symbols.set(symbol.address,symbol);
   const listing=generateListing(memory,{...options,symbols:[...symbols.values()].sort((a,b)=>a.address-b.address)});
   if(found&&!found.success)warnings.push('Таблица символов заполнена; первый проход остановлен.');
   if(found&&found.reason!=='end')warnings.push('Первый проход остановлен: '+found.reason);
   if(listing.reason!=='end')warnings.push('Листинг остановлен раньше конца: '+listing.reason);
   if(store.get().project?.id!==before.project.id||store.get().session!==before.session)return;
   setResult({listing,generated:found?.symbols??[],warnings,project:before.project.id,session:before.session,snapshot:snap,offset:shift,start:first,end:last,presentation});setLimit(500);setFilter('');setTab('listing');
  }catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}
 }
 const merged=useMemo(()=>result&&s.project?.id===result.project?mergeGeneratedSymbols(s.project.labels,result.generated,result.snapshot):null,[result,s.project]);
 const mappingChanged=!!result&&mapping(result.snapshot)!==mapping(s.snapshot);
 async function saveSymbols(){if(!result||result.offset||mappingChanged)return;setBusy(true);setError('');try{const state=store.get();if(state.project?.id!==result.project||state.session!==result.session)throw Error('Проект изменился. Сформируйте листинг заново.');const next=mergeGeneratedSymbols(state.project.labels,result.generated,result.snapshot);if(next.added){updateProject({labels:next.labels});await flushResearch();}setMessage('Сохранено новых меток: '+next.added+'. Существующие имена сохранены.');}catch(e){setError(String(e));}finally{setBusy(false);}}
 async function download(){if(!result)return;setBusy(true);setError('');try{const text=result.presentation==='readable'?result.listing.sourceText:result.presentation==='screen'?result.listing.text:result.listing.rawText;if(!window.desktop)throw Error('Сохранение доступно в приложении MSXLab.');const saved=await window.desktop.exportListing(result.project,text+'\n');setMessage('Листинг сохранён: '+saved.path);}catch(e){setError(String(e));}finally{setBusy(false);}}

 function jump(n:number){if(!result)return;const physical=(n+result.offset)&65535;select(physical,'cpu');openView('disassembler',{fixedAddress:physical,followPC:false,listingMode:'annotated'});}
 const rows=result?.listing.rows.filter(r=>(external||r.kind!=='equ-external')&&(!filter||(hex(r.address)+' '+r.logicalText+' '+r.text).toLowerCase().includes(filter.toLowerCase())))??[];
 const outputMode=result?.listing.rows[0]?.text.startsWith('\t')?'source':'screen';
 // Presentation is selected before running; the current result keeps the original source/screen dialect.
 return <div className="duad-panel">
  <div className="duad-heading"><FileCode2 size={18}/><strong>DUAD</strong><span>Дизассемблер на JavaScript · память CPU</span></div>
  <form className="panel-tools duad-tools" onSubmit={e=>{e.preventDefault();void run();}}>
   <label>Начало<input aria-label="DUAD начало" value={start} maxLength={6} onChange={e=>setStart(e.target.value)}/></label>
   <label>Конец<input aria-label="DUAD конец" value={end} maxLength={6} onChange={e=>setEnd(e.target.value)}/></label>
   <button type="button" onClick={current} title="Взять выбранную процедуру или адрес"><Crosshair size={15}/>Текущая</button>
   <button type="submit" className="duad-primary" disabled={busy||!s.snapshot}>{busy?<LoaderCircle size={15} className="duad-spinning"/>:<Play size={15}/>}Сформировать</button>
  </form>
  <details className="duad-settings"><summary>Настройки и типы данных</summary>
   <div className="panel-tools duad-tools"><label>Смещение<input aria-label="DUAD смещение" value={offset} maxLength={6} onChange={e=>setOffset(e.target.value)}/></label><label>Вывод<select aria-label="DUAD формат" value={presentation} onChange={e=>setPresentation(e.target.value as typeof presentation)}><option value="readable">Читаемый листинг</option><option value="original">Исходный формат DUAD</option><option value="screen">Экранный формат</option></select></label></div>
   <div className="duad-options"><label><input type="checkbox" checked={collect} onChange={e=>setCollect(e.target.checked)}/>Создавать символы для адресов внутри диапазона</label><label><input type="checkbox" checked={existing} onChange={e=>setExisting(e.target.checked)}/>Использовать метки проекта</label><label><input type="checkbox" checked={immediate} onChange={e=>setImmediate(e.target.checked)}/>Имена для 16-битных операндов LD</label><label><input type="checkbox" checked={projectData} onChange={e=>setProjectData(e.target.checked)}/>Типы DB, DW и MSG из меток проекта</label></div>
   <p className="duad-note">DUAD использует имена до 6 символов. Проект сохраняет полные имена. При смещении используются только заданные ниже блоки.</p>
   <div className="duad-data-ranges">{ranges.map((r,i)=><div key={i}><select aria-label={`DUAD тип блока ${i+1}`} value={r.type} onChange={e=>setRanges(ranges.map((x,j)=>j===i?{...x,type:Number(e.target.value) as DataRange['type']}:x))}><option value="1">DB · байты</option><option value="2">DW · слова</option><option value="3">MSG · строка</option><option value="4">DS · резерв</option></select><input aria-label={`DUAD начало блока ${i+1}`} value={r.start} maxLength={6} onChange={e=>setRanges(ranges.map((x,j)=>j===i?{...x,start:e.target.value}:x))}/><span>—</span><input aria-label={`DUAD конец блока ${i+1}`} value={r.end} maxLength={6} onChange={e=>setRanges(ranges.map((x,j)=>j===i?{...x,end:e.target.value}:x))}/><button onClick={()=>setRanges(ranges.filter((_,j)=>j!==i))} title="Удалить блок"><Trash2 size={14}/></button></div>)}</div>
   <button onClick={()=>setRanges([...ranges,{start,end,type:1}])}><Plus size={14}/>Добавить блок данных</button>
  </details>
  {error&&<p className="duad-error" role="alert">{error}</p>}{message&&<p className="duad-note" role="status">{message}</p>}
  {!result?<div className="duad-empty">Выберите диапазон памяти и нажмите «Сформировать».<br/>Листинг появится здесь, без запуска Z80-версии DUAD.</div>:<>
   <div className="panel-tools duad-tools"><button aria-pressed={tab==='listing'} onClick={()=>setTab('listing')}>Листинг · {result.listing.rows.length}</button><button aria-pressed={tab==='symbols'} onClick={()=>setTab('symbols')}>Символы · {result.listing.symbols.length}</button><button disabled={busy} onClick={()=>void download()}><Download size={14}/>Сохранить .asm</button><button disabled={busy||!merged?.added||!!result.offset||mappingChanged} onClick={()=>void saveSymbols()} title={mappingChanged?'Карта памяти изменилась — сформируйте заново':result.offset?'Для сохранения меток смещение должно быть 0000':'Добавить отсутствующие метки в проект'}><Tags size={14}/>Сохранить метки{merged?.added?' · '+merged.added:''}</button></div>
   {!!result.warnings.length&&<details className="duad-warnings"><summary>Замечания · {result.warnings.length}</summary>{result.warnings.map((w,i)=><p key={i}>{w}</p>)}</details>}
   {tab==='listing'?<><div className="panel-tools duad-tools"><input className="duad-filter" aria-label="DUAD фильтр" placeholder="Найти в листинге…" value={filter} onChange={e=>{setFilter(e.target.value);setLimit(500);}}/><label><input type="checkbox" checked={external} onChange={e=>setExternal(e.target.checked)}/>Внешние EQU</label><span>${hex(result.start)}–${hex(result.end)} · {outputMode==='screen'?'экран':'исходник'}</span></div><div className="duad-scroll"><table><thead><tr><th>Адрес</th><th>Коды</th><th>Листинг</th></tr></thead><tbody>{rows.slice(0,limit).map((r,i)=><tr key={i} className={r.showAddress&&((r.address+result.offset)&65535)===s.selected?'duad-selected':''}><td>{r.showAddress?<button onClick={()=>jump(r.address)}>${hex(r.address)}</button>:''}</td><td>{r.bytes.map(hexByte=>hex(hexByte).slice(-2)).join(' ')}</td><td><pre>{result.presentation==='readable'?r.logicalText:r.text}</pre></td></tr>)}</tbody></table>{rows.length>limit&&<button className="duad-more" onClick={()=>setLimit(limit+500)}>Показать ещё · осталось {rows.length-limit}</button>}</div></>:<div className="duad-scroll"><table><thead><tr><th>Адрес</th><th>Имя DUAD</th></tr></thead><tbody>{result.listing.symbols.map(symbol=><tr key={symbol.address}><td><button onClick={()=>jump(symbol.address)}>${hex(symbol.address)}</button></td><td><code>{symbol.name.trim()}</code></td></tr>)}</tbody></table></div>}
  </>}
 </div>;
}
