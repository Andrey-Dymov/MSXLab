import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(predicate,message){const deadline=Date.now()+6000;while(!predicate()){if(Date.now()>deadline)throw Error(message);await delay(5);}}
try{
 const {store,flushResearch}=await server.ssrLoadModule('/src/state/debugger.ts');
 const {aiTasks,queuedAi,cancelAiTask}=await server.ssrLoadModule('/src/state/aiTasks.ts');
 const {startBatchRecognition}=await server.ssrLoadModule('/src/state/batchRecognition.ts');
 const {generalCallGraph}=await server.ssrLoadModule('/src/backend/generalCallGraph.ts');
 const scope={primary:3,secondary:0};
 const module={id:'m',name:'Тестовый модуль',description:'',color:'#abc'};
 const addresses=[0x8100,0x8200,0x9000,0x8300,0x9100,0x8400];
 const cpu=Array(65536).fill(0);for(const address of addresses)cpu[address]=0xc9;
 const labels=[{id:'data',name:'DATA_9000',address:0x9000,end:0x9003,type:'DATA DB',space:'cpu',memoryScope:scope,moduleId:'m',comment:''},{id:'known',name:'KNOWN',address:0x8500,end:0x8500,type:'PROC',space:'cpu',memoryScope:scope,moduleId:'m',title:'Известная процедура',description:'Возвращает управление.'}];
 const snapshot={cpu,pages:[{start:0,end:65535,format:'RAM'}],memorySlots:{columns:[{primary:3,secondary:0,activePages:[0,1,2,3]}]}};
 function seed(){store.set({project:{id:'batch-test',name:'Batch',labels:structuredClone(labels),modules:[module],breakpoints:[]},snapshot:structuredClone(snapshot),session:7,saved:true,error:''});}
 function graph(){const nodes=addresses.map((address,id)=>({id,address,end:address===0x9000?0x9003:address,kind:address>=0x9000?'data':'code',group:0,moduleId:'m',memoryScope:scope,named:false,documented:false,name:'$'+address.toString(16),title:'',labelId:address===0x9000?'data':undefined}));nodes.push({id:6,address:0x8500,end:0x8500,kind:'code',group:0,moduleId:'m',memoryScope:scope,named:true,documented:true,name:'KNOWN',title:'Известная'});return {nodes,edges:nodes.slice(0,6).map((n,i)=>({from:6,to:i,kind:n.kind==='data'?'read':'call',command:'CALL',sites:Array.from({length:6-i},(_,j)=>0x8500+j)})),groupNames:[module.name]};}
 let starts=[],active=0,peak=0,saved=[],failing=null;
 globalThis.window={desktop:{saveProject:async(id,p)=>{saved.push(structuredClone(p));return true;},logAiError:async()=>true,analyzeAssembly:async text=>{const address=Number.parseInt(text.match(/началом \$([0-9A-F]+)/)[1],16);return request(address,false);},analyzeData:async input=>{const address=Number.parseInt(JSON.parse(input.context).entry.slice(1),16);return request(address,true);}}};
 async function request(address,data){starts.push(address);active++;peak=Math.max(peak,active);await delay(25);active--;if(address===failing)throw Error('Synthetic failure');return data?{blocks:[{offset:0,type:'DATA DB',format:'hex',name:'BYTES_'+address.toString(16).toUpperCase(),length:address===0x9000?4:1,title:'Байты',description:'Служебные значения',analysis:'Читаются кодом'}]}:{text:'Возвращает управление.',title:'Возврат',suggestions:[{name:'RETURN_'+address.toString(16).toUpperCase(),type:'PROC',address,end:address}]};}
 seed();const input=graph(),id=startBatchRecognition(input,0);input.nodes.push({...input.nodes[0],id:7,address:0x8600});await until(()=>['ready','error','cancelled','saved'].includes(aiTasks.get().find(t=>t.id===id)?.status),'Batch must complete');await flushResearch();
 assert.deepEqual(starts,addresses,'Code and data must begin in descending reference importance');assert.equal(peak,3,'Batch must share exactly three AI channels');assert.equal(store.get().project.labels.filter(l=>l.aiAnalyzedAt||l.name.startsWith('BYTES_')).length,6);for(const l of store.get().project.labels.filter(l=>addresses.includes(l.address))){assert.equal(l.moduleId,'m');assert.deepEqual(l.memoryScope,scope);assert(l.type==='PROC'||l.type==='DATA DB');}assert.equal(store.get().project.labels.find(l=>l.address===0x9000).end,0x9003);assert.equal(saved.at(-1).labels.length,7);assert.equal(aiTasks.get().find(t=>t.id===id).completed,6);assert.equal(aiTasks.get().find(t=>t.id===id).current,6);assert.equal(aiTasks.get().find(t=>t.id===id).total,6,'Mutating the caller’s graph object must not add targets to the batch');
 seed();starts=[];peak=0;failing=0x8200;const failedId=startBatchRecognition(graph(),0);await until(()=>['ready','error','saved'].includes(aiTasks.get().find(t=>t.id===failedId)?.status),'Failure must not stall later blocks');await flushResearch();assert.equal(starts.length,6);assert.equal(aiTasks.get().find(t=>t.id===failedId).failed,1);assert.equal(aiTasks.get().find(t=>t.id===failedId).completed,5);assert.equal(aiTasks.get().find(t=>t.id===failedId).failures[0].address,0x8200);assert(store.get().project.labels.some(l=>l.address===0x8400&&l.name==='RETURN_8400'));failing=null;
 seed();starts=[];const cancelledId=startBatchRecognition(graph(),0);await until(()=>starts.length===3,'First three must start');cancelAiTask(cancelledId);await delay(100);assert.equal(starts.length,3,'Cancelled batch must not start new blocks');assert.deepEqual(store.get().project.labels,labels,'Cancelled inflight results must not be applied');
 seed();starts=[];const staleId=startBatchRecognition(graph(),0);await until(()=>starts.length===3,'Stale test must start');store.set({project:{...store.get().project,id:'different'}});await delay(100);assert.deepEqual(store.get().project.labels,labels,'Results from another project must not be applied');assert.equal(starts.length,3,'Stale context must stop new requests');
 seed();starts=[];const memoryId=startBatchRecognition(graph(),0);await until(()=>starts.length===3,'Memory test must start');store.set({snapshot:{...store.get().snapshot,memorySlots:{columns:[{primary:2,secondary:0,activePages:[0,1,2,3]}]}}});await delay(100);assert.deepEqual(store.get().project.labels,labels,'Changed physical memory must reject inflight results');assert.equal(starts.length,3);
 seed();starts=[];const editId=startBatchRecognition(graph(),0);await until(()=>starts.length===3,'Edit test must start');const edited={id:'user-edit',address:0x8100,end:0x8100,name:'MANUAL_RETURN',type:'PROC',space:'cpu',memoryScope:scope,moduleId:'m',title:'Ручное описание',comment:'Сохранить'};store.set({project:{...store.get().project,labels:[...store.get().project.labels,edited]}});const changedCpu=[...store.get().snapshot.cpu];changedCpu[0x8200]=0;store.set({snapshot:{...store.get().snapshot,cpu:changedCpu}});await until(()=>['ready','error','saved'].includes(aiTasks.get().find(t=>t.id===editId)?.status),'Edits must not stall completion');await flushResearch();assert.deepEqual(store.get().project.labels.find(l=>l.address===0x8100),edited,'Concurrent manual label must survive');assert(!store.get().project.labels.some(l=>l.address===0x8200),'Changed source bytes must not receive stale analysis');assert.equal(aiTasks.get().find(t=>t.id===editId).skipped,1);assert.equal(aiTasks.get().find(t=>t.id===editId).failed,1);
 seed();starts=[];let release;const holder=queuedAi('Independent request',()=>new Promise(resolve=>{active++;peak=Math.max(peak,active);release=()=>{active--;resolve(true);};}));peak=0;const sharedId=startBatchRecognition(graph(),0);await until(()=>starts.length===2,'One occupied channel must allow only two batch calls');assert.equal(active,3);release();await holder;await until(()=>['ready','error','saved'].includes(aiTasks.get().find(t=>t.id===sharedId)?.status),'Shared channel batch must complete');await flushResearch();assert.equal(peak,3,'Independent requests and batch must share maximum three channels');
 const originalData=window.desktop.analyzeData,logs=[];window.desktop.logAiError=async entry=>{logs.push(entry);return true;};
 for(const invalid of [{offset:0,length:4,title:' ',description:' '},{offset:1,length:3,title:'Байты',description:'Только хвост блока'}]){
  seed();starts=[];const dataGraph=graph();for(const node of dataGraph.nodes)if(node.address!==0x9000)node.group=1;
  window.desktop.analyzeData=async()=>({blocks:[{format:'hex',name:'INVALID_DATA',analysis:'Ответ',...invalid}]});
  const invalidId=startBatchRecognition(dataGraph,0);await until(()=>['ready','error','saved'].includes(aiTasks.get().find(t=>t.id===invalidId)?.status),'Invalid data response must complete with recorded failure');await flushResearch();
  const task=aiTasks.get().find(t=>t.id===invalidId);assert.equal(task.completed,0);assert.equal(task.failed,1);assert.equal(task.current,1);assert.equal(task.failures[0].address,0x9000);assert.deepEqual(store.get().project.labels,labels,'Empty explanation or missing root must not overwrite unknown data');
  assert(logs.some(entry=>entry.taskId===invalidId&&entry.operation==='batch-recognition'&&entry.address===0x9000&&entry.error.includes('$9000 (data)')),'Failure journal must identify rejected data block');
  const incomplete=aiTasks.get().find(t=>t.id===invalidId);
  assert.equal(incomplete.remaining,1,'Rejected original target remains unknown even when absent from rebuilt graph');
  assert.match(incomplete.progress,/Обход завершён.*1 не распознано/);
  assert(logs.some(entry=>entry.taskId===invalidId&&entry.operation==='batch-summary'&&entry.remaining===1&&entry.unresolved.includes('$9000')),'Journal must preserve partial completion and unresolved addresses');
 }
 window.desktop.analyzeData=originalData;
 // Unknown data previews may overlap even though their entry addresses differ.
 // Hold the first reply so a second worker would expose a stale label footprint.
 function overlapGraph(){return {nodes:[0x9000,0x9002].map((address,id)=>({id,address,end:address,kind:'data',group:0,moduleId:'m',memoryScope:scope,named:false,documented:false,name:'$'+address.toString(16),title:''})),edges:[],groupNames:[module.name]};}
 function seedOverlap(){seed();store.set({project:{...store.get().project,labels:[]}});}
 let releaseOverlap,overlapStarts=[],overlapActive=0,overlapPeak=0;
 window.desktop.analyzeData=async input=>{
  const context=JSON.parse(input.context),address=Number.parseInt(context.entry.slice(1),16);
  overlapStarts.push({address,context,labels:structuredClone(store.get().project.labels)});overlapActive++;overlapPeak=Math.max(overlapPeak,overlapActive);
  if(address===0x9000)await new Promise(resolve=>{releaseOverlap=resolve;});
  overlapActive--;
  return {blocks:[{offset:0,length:1,format:'hex',name:'BYTE_'+address.toString(16).toUpperCase(),title:'Служебный байт',description:'Значение состояния',analysis:'Используется кодом'}]};
 };
 seedOverlap();const overlapId=startBatchRecognition(overlapGraph(),0);
 await until(()=>overlapStarts.length>0,'First overlapping data block must start');await delay(40);
 assert.deepEqual(overlapStarts.map(item=>item.address),[0x9000],'Overlapping previews must wait before submitting another request');
 releaseOverlap();await until(()=>['ready','error','saved'].includes(aiTasks.get().find(t=>t.id===overlapId)?.status),'Overlapping data recognition must complete');await flushResearch();
 assert.deepEqual(overlapStarts.map(item=>item.address),[0x9000,0x9002]);assert(overlapStarts[1].labels.some(label=>label.address===0x9000&&label.name==='BYTE_9000'),'Waiting worker must observe the preceding saved label before building and submitting its request');assert.equal(overlapPeak,1,'Overlapping preview ranges must serialize while independent ranges can use other channels');
 const overlapTask=aiTasks.get().find(t=>t.id===overlapId);
 assert.equal(overlapTask.completed,2,'An earlier batch save must not discard an adjacent unknown data result');assert.equal(overlapTask.skipped,0);assert.equal(overlapTask.failed,0);
 assert.deepEqual(store.get().project.labels.map(label=>[label.address,label.name]),[[0x9000,'BYTE_9000'],[0x9002,'BYTE_9002']]);
 seedOverlap();overlapStarts=[];const overlapCancelId=startBatchRecognition(overlapGraph(),0);
 await until(()=>overlapStarts.length===1,'Cancellation regression must start first preview');cancelAiTask(overlapCancelId);releaseOverlap();await delay(100);
 assert.equal(overlapStarts.length,1,'Cancelling a batch must not submit a worker waiting for an overlapping range');assert.deepEqual(store.get().project.labels,[],'Cancelled overlap analysis must not save inflight replies');
 window.desktop.analyzeData=originalData;
 seed();starts=[];peak=0;
 const chain={nodes:[0x8100,0x8200,0x8300].map((address,id)=>({id,address,end:address,kind:'code',group:0,moduleId:'m',memoryScope:scope,named:false,documented:false,name:'$'+address.toString(16),title:''})),edges:[{from:0,to:1,kind:'call',command:'CALL'},{from:1,to:2,kind:'call',command:'CALL'}],groupNames:[module.name]};
 const chainId=startBatchRecognition(chain,0);await until(()=>['ready','error'].includes(aiTasks.get().find(t=>t.id===chainId)?.status),'Dependency chain must complete');await flushResearch();
 assert.deepEqual(starts,[0x8300,0x8200,0x8100],'Callees must finish before their callers start');assert.equal(peak,1,'Dependent levels must not run concurrently');assert.equal(aiTasks.get().find(t=>t.id===chainId).completed,3);
 // A provisional broad procedure hides its own call target until verified
 // recognition shrinks the enclosing range. The regenerated graph must feed
 // that newly exposed unknown back into the same task, exactly once.
 function seedDiscovery(){
  seed();const memory=Array(65536).fill(0);
  memory.splice(0x8500,4,0xcd,0x00,0x81,0xc9);
  memory.splice(0x8100,4,0xcd,0x08,0x81,0xc9);memory[0x8108]=0xc9;
  const state=store.get();
  store.set({project:{...state.project,labels:[labels[1],{id:'provisional',name:'PROC_8100',address:0x8100,end:0x8110,type:'PROC',space:'cpu',memoryScope:scope,moduleId:'m',comment:''}]},snapshot:{...state.snapshot,cpu:memory,memorySlots:{columns:[{primary:3,secondary:0,format:'RAM',activePages:[0,1,2,3]}]}}});
  const current=store.get();return generalCallGraph(current.snapshot,current.project.labels,current.project.modules);
 }
 const originalAssembly=window.desktop.analyzeAssembly;
 let discoveryStarts=[],releaseDiscovery;
 window.desktop.analyzeAssembly=async text=>{
  const address=Number.parseInt(text.match(/началом \$([0-9A-F]+)/)[1],16);
  discoveryStarts.push(address);
  if(address===0x8108)await new Promise(resolve=>{releaseDiscovery=resolve;});
  return {text:'Возвращает управление.',title:'Возврат',suggestions:[{name:'DISCOVERED_'+address.toString(16).toUpperCase(),type:'PROC',address,end:address===0x8100?0x8103:address}]};
 };
 let discoveredGraph=seedDiscovery(),discoveryGroup=discoveredGraph.nodes.find(node=>node.address===0x8100).group;
 assert.deepEqual(discoveredGraph.nodes.filter(node=>node.group===discoveryGroup&&!node.documented).map(node=>node.address),[0x8100],'Provisional range initially conceals its internal call target');
 const discoveryId=startBatchRecognition(discoveredGraph,discoveryGroup);
 await until(()=>discoveryStarts.length===2,'Newly exposed call target must enter the same batch');
 const growingTask=aiTasks.get().find(task=>task.id===discoveryId);
 assert.equal(growingTask.total,2,'Progress total must include targets revealed by recognition');assert.equal(growingTask.completed,1);assert.equal(growingTask.status,'running');
 releaseDiscovery();await until(()=>['ready','error'].includes(aiTasks.get().find(task=>task.id===discoveryId)?.status),'Expanded discovery batch must complete');await flushResearch();
 assert.deepEqual(discoveryStarts,[0x8100,0x8108],'Each discovered entry must be analyzed exactly once');
 const discoveryTask=aiTasks.get().find(task=>task.id===discoveryId);
 assert.equal(discoveryTask.completed,2);assert.equal(discoveryTask.current,2);assert.equal(discoveryTask.remaining,0);assert.equal(discoveryTask.total,2);
 assert.equal(store.get().project.labels.find(label=>label.address===0x8100).end,0x8103);
 assert.equal(store.get().project.labels.find(label=>label.address===0x8108).moduleId,'m','Discovered target retains module ownership');
 // Failed newly discovered entries stay visible in the result and are not
 // repeatedly rediscovered and requeued during this run.
 discoveryStarts=[];window.desktop.analyzeAssembly=async text=>{
  const address=Number.parseInt(text.match(/началом \$([0-9A-F]+)/)[1],16);discoveryStarts.push(address);
  if(address===0x8108)throw Error('Discovery synthetic failure');
  return {text:'Возвращает управление.',suggestions:[{name:'DISCOVERED_ROOT',type:'PROC',address,end:0x8103}]};
 };
 discoveredGraph=seedDiscovery();discoveryGroup=discoveredGraph.nodes.find(node=>node.address===0x8100).group;
 const discoveryFailureId=startBatchRecognition(discoveredGraph,discoveryGroup);
 await until(()=>['ready','error'].includes(aiTasks.get().find(task=>task.id===discoveryFailureId)?.status),'Failed newly discovered block must not loop');await flushResearch();
 assert.deepEqual(discoveryStarts,[0x8100,0x8108]);
 const discoveryFailure=aiTasks.get().find(task=>task.id===discoveryFailureId);
 assert.equal(discoveryFailure.total,2);assert.equal(discoveryFailure.completed,1);assert.equal(discoveryFailure.failed,1);assert.equal(discoveryFailure.remaining,1);
 assert(logs.some(entry=>entry.taskId===discoveryFailureId&&entry.operation==='batch-summary'&&entry.remaining===1),'Final journal must include unresolved newly discovered block');
 // Cancelling before the first save prevents rebuilding and starting a new wave.
 discoveryStarts=[];window.desktop.analyzeAssembly=async text=>{
  const address=Number.parseInt(text.match(/началом \$([0-9A-F]+)/)[1],16);discoveryStarts.push(address);
  await new Promise(resolve=>{releaseDiscovery=resolve;});
  return {text:'Возвращает управление.',suggestions:[{name:'CANCELLED_DISCOVERY',type:'PROC',address,end:0x8103}]};
 };
 discoveredGraph=seedDiscovery();discoveryGroup=discoveredGraph.nodes.find(node=>node.address===0x8100).group;
 const discoveryCancelId=startBatchRecognition(discoveredGraph,discoveryGroup);
 await until(()=>discoveryStarts.length===1,'Cancellation test must start provisional entry');cancelAiTask(discoveryCancelId);releaseDiscovery();await delay(100);
 assert.deepEqual(discoveryStarts,[0x8100],'Cancelled task must not launch newly discovered blocks');assert.equal(store.get().project.labels.find(label=>label.id==='provisional').end,0x8110,'Cancelled first result must not expose or save a new range');
 // The displayed/input graph can be stale or incomplete. All real unknown
 // members of the saved module must count immediately, not only visible ones.
 seedDiscovery();{
  const state=store.get(),memory=[...state.snapshot.cpu];
  memory.splice(0x8500,7,0xcd,0x00,0x81,0xcd,0x00,0x82,0xc9);memory[0x8100]=0xc9;memory[0x8200]=0xc9;
  store.set({project:{...state.project,labels:[{...labels[1],end:0x8506}]},snapshot:{...state.snapshot,cpu:memory}});
 }
 const actualState=store.get(),actualGraph=generalCallGraph(actualState.snapshot,actualState.project.labels,actualState.project.modules);
 const partialGraph=structuredClone(actualGraph),hiddenId=partialGraph.nodes.find(node=>node.address===0x8200).id;
 partialGraph.nodes=partialGraph.nodes.filter(node=>node.id!==hiddenId);
 const ids=new Map(partialGraph.nodes.map((node,index)=>[node.id,index]));partialGraph.nodes.forEach((node,index)=>{node.id=index;});
 partialGraph.edges=partialGraph.edges.filter(edge=>ids.has(edge.from)&&ids.has(edge.to)).map(edge=>({...edge,from:ids.get(edge.from),to:ids.get(edge.to)}));
 discoveryStarts=[];window.desktop.analyzeAssembly=async text=>{
  const address=Number.parseInt(text.match(/началом \$([0-9A-F]+)/)[1],16);discoveryStarts.push(address);await delay(15);
  return {text:'Возврат.',suggestions:[{name:'COMPLETE_'+address.toString(16).toUpperCase(),type:'PROC',address,end:address}]};
 };
 const completeModuleId=startBatchRecognition(partialGraph,partialGraph.nodes.find(node=>node.address===0x8100).group);
 assert.equal(aiTasks.get().find(task=>task.id===completeModuleId).total,2,'Initial count must include all real unknown module members even when input graph omits one');
 await until(()=>['ready','error'].includes(aiTasks.get().find(task=>task.id===completeModuleId)?.status),'Complete real module queue must finish');await flushResearch();
 assert.deepEqual([...discoveryStarts].sort((a,b)=>a-b),[0x8100,0x8200]);assert.equal(aiTasks.get().find(task=>task.id===completeModuleId).remaining,0);
 // More than one bounded wave must drain the full initial list without a
 // top-ten cap or dropping the remainder at the first twelve completions.
 seed();const waveAddresses=Array.from({length:15},(_,index)=>0xa000+index*16),waveMemory=[...store.get().snapshot.cpu];
 for(const address of waveAddresses)waveMemory[address]=0xc9;
 store.set({project:{...store.get().project,labels:[labels[1]]},snapshot:{...store.get().snapshot,cpu:waveMemory}});
 const waveGraph={nodes:waveAddresses.map((address,id)=>({id,address,end:address,kind:'code',group:0,moduleId:'m',memoryScope:scope,named:false,documented:false,name:'$'+address.toString(16),title:''})),edges:[],groupNames:[module.name]};
 discoveryStarts=[];let waveActive=0,wavePeak=0;
 window.desktop.analyzeAssembly=async text=>{
  const address=Number.parseInt(text.match(/началом \$([0-9A-F]+)/)[1],16);discoveryStarts.push(address);waveActive++;wavePeak=Math.max(wavePeak,waveActive);await delay(15);waveActive--;
  return {text:'Возврат.',suggestions:[{name:'WAVE_'+address.toString(16).toUpperCase(),type:'PROC',address,end:address}]};
 };
 const waveId=startBatchRecognition(waveGraph,0);assert.equal(aiTasks.get().find(task=>task.id===waveId).total,15);
 await until(()=>['ready','error'].includes(aiTasks.get().find(task=>task.id===waveId)?.status),'All fifteen blocks across waves must finish');await flushResearch();
 assert.deepEqual(discoveryStarts,waveAddresses);assert.equal(new Set(discoveryStarts).size,15);assert.equal(wavePeak,3);
 const waveTask=aiTasks.get().find(task=>task.id===waveId);assert.equal(waveTask.completed,15);assert.equal(waveTask.current,15);assert.equal(waveTask.remaining,0);assert.equal(waveTask.failed,0);
 window.desktop.analyzeAssembly=originalAssembly;
 console.log('PASS batch recognition: complete module discovery, growing progress, bounded failures, dependency order, three channels and cancellation');
}finally{await server.close();}
