import {requestProcedureRecognition} from './procedureRecognition';
import {moduleDependencyLevels} from '../backend/batchOrder';
import {generalCallGraph,type GeneralGraph} from '../backend/generalCallGraph';
import type {Label,Snapshot} from '../backend/types';
import {graphPriorities} from '../backend/modules';
import {visibleLabels} from '../backend/visibleLabels';
import {labelDocumented} from '../backend/labelText';
import {isData} from '../backend/research';
import {procedureAnalysisInput,applyProcedureAnalysis} from '../backend/procedure-analysis';
import {dataContext} from '../backend/data-context';
import {applyDataLabels} from '../backend/data-labels';
import formats from '../data/data-formats.json';
import {store,updateProject} from './debugger';
import {aiTasks,createAiTask,updateAiTask,queuedAi,reportAiError} from './aiTasks';

const mapping=(snapshot:Snapshot)=>JSON.stringify([snapshot.pages,snapshot.memorySlots]);
const addressName=(address:number)=>'$'+address.toString(16).toUpperCase().padStart(4,'0');
/** Collect every unknown block in a module, ordered from callees to callers. */
export function batchCandidates(graph:GeneralGraph,group:number){
 const internal={...graph,edges:graph.edges.filter(edge=>graph.nodes[edge.from].group===group&&graph.nodes[edge.to].group===group)};
 const counts=new Map(graphPriorities(internal,Infinity).map(item=>[item.id,item.count])),levels=moduleDependencyLevels(graph,group),seen=new Set<string>();
 return graph.nodes.filter(node=>{
  if(node.group!==group||node.documented!==false)return false;
  const key=JSON.stringify([node.address,node.memoryScope]);if(seen.has(key))return false;seen.add(key);return true;
 }).sort((a,b)=>(levels.get(a.id)||0)-(levels.get(b.id)||0)||(counts.get(b.id)||0)-(counts.get(a.id)||0)||a.address-b.address).map(node=>({...node,references:counts.get(node.id)||0,dependencyLevel:levels.get(node.id)||0}));
}
export function batchRecognitionKey(graph:GeneralGraph,group:number){
 const state=store.get(),members=graph.nodes.filter(node=>node.group===group),moduleIds=[...new Set(members.map(node=>node.moduleId).filter(Boolean))];
 return JSON.stringify([state.project?.id,state.session,state.snapshot?mapping(state.snapshot):null,moduleIds.length===1?'module:'+moduleIds[0]:members.map(node=>[node.address,node.memoryScope])]);
}
export function activeBatchForGroup(graph:GeneralGraph,group:number){
 const state=store.get(),key=batchRecognitionKey(graph,group),addresses=new Set(graph.nodes.filter(node=>node.group===group).map(node=>node.address));
 return aiTasks.get().find(task=>task.batch&&!task.cancelled&&task.project===state.project?.id&&task.session===state.session&&['waiting','running'].includes(task.status)&&(task.batchKey===key||task.items?.some(item=>addresses.has(item.address))));
}
export function startBatchRecognition(graph:GeneralGraph,group:number){
 graph=structuredClone(graph);
 const initial=store.get();if(!initial.project||!initial.snapshot)throw Error('Нет открытого проекта или снимка памяти.');
 const projectId=initial.project.id,session=initial.session,map=mapping(initial.snapshot),nodes=batchCandidates(graph,group);
 const batchKey=batchRecognitionKey(graph,group);
 const existing=activeBatchForGroup(graph,group);if(existing)return existing.id;
 const moduleIds=new Set(graph.nodes.filter(node=>node.group===group).map(node=>node.moduleId).filter((value):value is string=>!!value&&!!initial.project!.modules?.some(module=>module.id===value)));
 const scopedAddress=(node:Pick<typeof nodes[number],'address'|'memoryScope'>)=>JSON.stringify([node.address,node.memoryScope]);
 const targetKey=scopedAddress;
 const anchors=new Set(graph.nodes.filter(node=>node.group===group).map(scopedAddress)),seen=new Set(nodes.map(targetKey));
 const relevantGroups=(updated:GeneralGraph)=>{
  if(moduleIds.size)return [...new Set(updated.nodes.filter(node=>!!node.moduleId&&moduleIds.has(node.moduleId)).map(node=>node.group))];
  // Proposed groups have no persistent ID: follow the group with the strongest overlap with its original members.
  const overlaps=new Map<number,number>();for(const node of updated.nodes)if(!node.moduleId&&anchors.has(scopedAddress(node)))overlaps.set(node.group,(overlaps.get(node.group)||0)+1);
  const best=[...overlaps].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0];return best?[best[0]]:[];
 };
 const makeItem=(node:typeof nodes[number])=>({address:node.address,kind:node.kind==='data'?'data' as const:'code' as const,name:node.named?node.name:addressName(node.address),references:node.references,status:'waiting' as 'waiting'|'running'|'saved'|'failed'|'skipped',error:undefined as string|undefined});
 const items=nodes.map(makeItem);
 const discover=(updated:GeneralGraph)=>{
  const additions=relevantGroups(updated).flatMap(group=>batchCandidates(updated,group)).filter(node=>{const key=targetKey(node);if(seen.has(key))return false;seen.add(key);anchors.add(scopedAddress(node));return true;});
  for(const node of additions){nodes.push(node);items.push(makeItem(node));}
  return additions.length;
 };
 discover(generalCallGraph(initial.snapshot,initial.project.labels,initial.project.modules||[]));
 if(!nodes.length)throw Error('В модуле нет неизвестных блоков.');
 const id=createAiTask('Распознать блоки · '+graph.groupNames[group],{batch:true,batchKey,project:projectId,session,total:items.length,current:0,completed:0,failed:0,skipped:0,activeNames:[],items});
 let cursor=0,processed=0,completed=0,failed=0,skipped=0;
 const failures:{address:number;error:string}[]=[],active=new Map<number,string>();
 const heldRanges=new Map<number,{start:number;end:number}>(),rangeWaiters=new Set<()=>void>();
 const overlaps=(start:number,end:number)=>[...heldRanges.values()].some(range=>range.start<=end&&range.end>=start);
 const releaseRange=(index:number)=>{heldRanges.delete(index);for(const wake of rangeWaiters)wake();rangeWaiters.clear();};
 async function acquireRange(index:number,start:number,end:number){
  while(overlaps(start,end)){
   if(cancelled())return false;currentState();
   // A short timeout also notices cancellation while the owning AI request is in flight.
   await new Promise<void>(resolve=>{const wake=()=>{clearTimeout(timer);rangeWaiters.delete(wake);resolve();};const timer=setTimeout(wake,100);rangeWaiters.add(wake);});
  }
  if(cancelled())return false;currentState();heldRanges.set(index,{start,end});return true;
 }
 const cancelled=()=>!aiTasks.get().find(task=>task.id===id)||!!aiTasks.get().find(task=>task.id===id)?.cancelled;
 const currentState=()=>{const state=store.get();if(state.project?.id!==projectId||state.session!==session||!state.snapshot||mapping(state.snapshot)!==map)throw Error('Проект, сеанс или карта памяти изменились.');return state as typeof state&{project:NonNullable<typeof state.project>;snapshot:Snapshot};};
 const progress=()=>{if(!cancelled())updateAiTask(id,{status:'running',progress:processed+' / '+items.length,total:items.length,current:processed,completed,failed,skipped,failures:[...failures],activeNames:[...active.values()],items:items.map(item=>({...item})),error:undefined});};
 const known=(address:number,kind:'code'|'data',labels:Label[],snapshot:Snapshot)=>visibleLabels(labels,snapshot).some(label=>label.space==='cpu'&&(kind==='data'?isData(label):['PROC','LABEL'].includes(label.type))&&labelDocumented(label)&&(label.address===address||(!label.extentUnknown&&label.address<=address&&label.end>=address&&(kind==='data'?isData(label):label.type==='PROC'))));
 const footprint=(labels:Label[],snapshot:Snapshot,start:number,end:number)=>JSON.stringify(visibleLabels(labels,snapshot).filter(label=>label.space==='cpu'&&label.address<=end&&label.end>=start));
 async function worker(waveEnd:number){
  while(!cancelled()){
   if(cursor>=waveEnd)return;const index=cursor++;
   const node=nodes[index],item=items[index];
   try{
    // Complete lower dependency levels before studying callers, keeping independent peers parallel.
    while(nodes.some((other,i)=>other.dependencyLevel<node.dependencyLevel&&['waiting','running'].includes(items[i].status))){
     if(cancelled())return;currentState();await new Promise(resolve=>setTimeout(resolve,50));
    }
    if(cancelled())return;active.set(index,addressName(node.address));item.status='running';progress();
    let before=currentState();if(known(node.address,item.kind,before.project.labels,before.snapshot)){item.status='skipped';item.error='Блок уже распознан или входит в описанный блок.';skipped++;continue;}
    const makeInput=()=>item.kind==='code'?procedureAnalysisInput(node.address,before.project.labels,before.snapshot):dataContext(before.snapshot.cpu,node.address,before.project.labels,before.snapshot);
    let input=makeInput();
    // Conflicting requests wait through both analysis and saving; disjoint blocks still use three channels.
    for(;;){
     if(!await acquireRange(index,node.address,input.end))return;
     before=currentState();
     if(known(node.address,item.kind,before.project.labels,before.snapshot))break;
     const fresh=makeInput(),held=heldRanges.get(index)!;
     if(fresh.end>held.end){releaseRange(index);input=fresh;continue;}
     input=fresh;break;
    }
    if(known(node.address,item.kind,before.project.labels,before.snapshot)){item.status='skipped';item.error='Распознан другим заданием или включён в описанный блок.';skipped++;continue;}
    const end=input.end,bytes=before.snapshot.cpu.slice(node.address,end+1),stamp=footprint(before.project.labels,before.snapshot,node.address,end);
    const request=(context:string)=>queuedAi(item.name,()=>{if(cancelled())throw Error('Анализ отменён.');currentState();return window.desktop!.analyzeAssembly(context,{address:node.address,end,project:projectId,taskId:id,module:node.moduleId});},id);
    const result=item.kind==='code'?await requestProcedureRecognition(input as ReturnType<typeof procedureAnalysisInput>,request,{project:projectId,taskId:id,module:node.moduleId}):await queuedAi(item.name,()=>{if(cancelled())throw Error('Анализ отменён.');currentState();return window.desktop!.analyzeData({context:(input as ReturnType<typeof dataContext>).text,maxLength:(input as ReturnType<typeof dataContext>).length,diagnostic:{address:node.address,end,project:projectId,taskId:id,module:node.moduleId}});},id);
    if(cancelled())return;
    const state=currentState();
    if(known(node.address,item.kind,state.project.labels,state.snapshot)){item.status='skipped';item.error='Распознан другим заданием или включён в описанный блок.';skipped++;continue;}
    if(bytes.some((byte,offset)=>state.snapshot.cpu[node.address+offset]!==byte))throw Error('Содержимое блока изменилось во время анализа.');
    if(footprint(state.project.labels,state.snapshot,node.address,end)!==stamp)throw Error('Метки диапазона изменились во время анализа; блок остался нераспознанным.');
    let labels:Label[];
    if(item.kind==='code')labels=applyProcedureAnalysis(state.project.labels,input as ReturnType<typeof procedureAnalysisInput>,result as Awaited<ReturnType<NonNullable<typeof window.desktop>['analyzeAssembly']>>,state.snapshot);
    else{
     const blocks=(result as Awaited<ReturnType<NonNullable<typeof window.desktop>['analyzeData']>>).blocks;
     if(!Array.isArray(blocks)||!blocks.length)throw Error('ИИ не предложил блоки данных.');
     const names=new Set<string>(),ranges:{start:number;end:number}[]=[],activeLabels=visibleLabels(state.project.labels,state.snapshot);
     const proposals=blocks.map(block=>{
      const format=formats.find(format=>format.format===block.format),start=node.address+block.offset,finish=start+block.length-1;
      if(!format||!(typeof block.title==='string'&&block.title.trim()||typeof block.description==='string'&&block.description.trim())||!Number.isInteger(block.offset)||!Number.isInteger(block.length)||block.offset<0||block.length<=0||finish>end||!/^[A-Z_][A-Z0-9_]{0,63}$/.test(block.name)||names.has(block.name)||ranges.some(range=>range.start<=finish&&range.end>=start))throw Error('ИИ предложил неверный или пересекающийся блок данных.');
      if(activeLabels.some(label=>label.space==='cpu'&&!['AREA','COMMENT'].includes(label.type)&&label.address<=finish&&label.end>=start&&(label.address!==node.address||labelDocumented(label))))throw Error('Предложенный диапазон пересекает существующую метку.');
      names.add(block.name);ranges.push({start,end:finish});
      return {address:start,end:finish,name:block.name,type:format.type,dataFormat:block.format,title:block.title,description:block.description,comment:block.description};
     });
     if(!proposals.some(proposal=>proposal.address===node.address))throw Error('ИИ не распознал начало выбранного блока данных.');
     labels=applyDataLabels(state.project.labels,proposals,node.memoryScope);
    }
    const previous=new Map(state.project.labels.map(label=>[label.id,label])),moduleId=state.project.modules?.some(module=>module.id===node.moduleId)?node.moduleId:undefined;
    labels=labels.map(label=>label!==previous.get(label.id)?{...label,aiAnalyzedAt:new Date().toISOString(),...(moduleId&&!label.moduleId?{moduleId}:{})}:label);
    // Store updates synchronously: concurrent workers always merge into the newest labels.
    if(cancelled())return;updateProject({labels});item.status='saved';completed++;
   }catch(error){if(cancelled())return;item.status='failed';item.error=String(error).replace(/^Error: /,'');failed++;failures.push({address:node.address,error:item.error});reportAiError(addressName(node.address)+' ('+item.kind+'): '+item.error,{operation:'batch-recognition',taskId:id,address:node.address,kind:item.kind,module:node.moduleId});}
   finally{releaseRange(index);active.delete(index);processed++;progress();}
  }
 }
 async function run(){
  while(!cancelled()){
   // Sort the remaining queue after discovery, without changing indices held by active workers.
   const pending=nodes.slice(cursor).map((node,offset)=>({node,item:items[cursor+offset]})).sort((a,b)=>a.node.dependencyLevel-b.node.dependencyLevel||b.node.references-a.node.references||a.node.address-b.node.address);
   pending.forEach(({node,item},offset)=>{nodes[cursor+offset]=node;items[cursor+offset]=item;});
   const waveEnd=Math.min(nodes.length,cursor+12);
   await Promise.all(Array.from({length:Math.min(3,waveEnd-cursor)},()=>worker(waveEnd)));
   if(cancelled())return;
   const state=currentState();discover(generalCallGraph(state.snapshot,state.project.labels,state.project.modules||[]));progress();
   if(cursor>=nodes.length)break;
  }
 }
 void run().then(()=>{
  if(cancelled())return;
  const state=currentState(),updated=generalCallGraph(state.snapshot,state.project.labels,state.project.modules||[]);
  const groups=new Set(relevantGroups(updated));
  const currentUnknown=updated.nodes.filter(node=>node.documented===false&&groups.has(node.group));
  const originalUnknown=nodes.filter(node=>!known(node.address,node.kind==='data'?'data':'code',state.project.labels,state.snapshot));
  const unresolved=[...new Map([...currentUnknown,...originalUnknown].map(node=>[scopedAddress(node),node])).values()];
  const remaining=unresolved.length,summary=(remaining||failed?'Обход завершён':'Готово')+' · '+completed+' сохранено'+(remaining?' · '+remaining+' не распознано':'')+(failed?' · '+failed+' ошибок':'')+(skipped?' · '+skipped+' уже описано':'');
  updateAiTask(id,{status:'ready',current:processed,completed,failed,skipped,remaining,activeNames:[],items:items.map(item=>({...item})),failures,progress:summary,error:undefined});
  reportAiError(summary+(remaining?' · Остались: '+unresolved.slice(0,40).map(node=>addressName(node.address)).join(', '):''),{operation:'batch-summary',taskId:id,project:projectId,module:[...moduleIds][0],savedModuleId:[...moduleIds][0],completed,failed,skipped,remaining,total:items.length,unresolved:unresolved.slice(0,40).map(node=>addressName(node.address))});
 }).catch(error=>{if(!cancelled()){reportAiError(error,{operation:'batch-recognition',taskId:id});updateAiTask(id,{status:'error',error:String(error),progress:'Ошибка'});}});
 return id;
}
