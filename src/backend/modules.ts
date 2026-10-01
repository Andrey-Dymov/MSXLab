import type {Label,ProjectModule,Snapshot} from './types';
import type {GeneralGraph} from './generalCallGraph';
import {labelSection,labelSections} from './labelSections';
import {visibleLabels} from './visibleLabels';
import {decode,instructionReference} from './disassemble';
export const moduleColors=['#70a7cf','#ac8dd1','#70b5a4','#d4ab68','#8e9db1'];
const scopeKey=(l:Pick<Label,'space'|'memoryScope'>)=>JSON.stringify([l.space,l.memoryScope?[l.memoryScope.primary,l.memoryScope.secondary??null,l.memoryScope.bank??null]:null]);
/** Explicit membership wins; otherwise inherit the smallest enclosing AREA in the same physical memory. */
export function labelModule(label:Label,labels:Label[],modules:ProjectModule[]){
 const valid=(id?:string)=>modules.find(m=>m.id===id);
 const explicit=valid(label.moduleId);if(explicit)return explicit;
 const anchored=modules.find(m=>m.anchors?.some(a=>a.space===label.space&&a.address===label.address&&scopeKey({...label,memoryScope:a.memoryScope})===scopeKey(label)));if(anchored)return anchored;
 return labels.filter(a=>a.id!==label.id&&a.type==='AREA'&&scopeKey(a)===scopeKey(label)&&a.address<=label.address&&a.end>=label.end&&valid(a.moduleId)).sort((a,b)=>(a.end-a.address)-(b.end-b.address)).map(a=>valid(a.moduleId))[0];
}
/** Keep saved memberships fixed; provisional unknown nodes follow their automatic community's known anchors. */
export function applyGraphModules(graph:GeneralGraph,modules:ProjectModule[]):GeneralGraph{
 if(!modules.length)return graph;
 const valid=new Set(modules.map(m=>m.id));
 const nodes=graph.nodes.map(n=>({...n,moduleId:valid.has(n.moduleId||'')?n.moduleId:modules.find(m=>m.anchors?.some(a=>a.space==='cpu'&&a.address===n.address&&scopeKey(a)===scopeKey({space:'cpu',memoryScope:n.memoryScope})))?.id}));
 const anchors=nodes.map(n=>({...n}));
 for(const node of nodes){if(node.moduleId)continue;
  const candidates=new Map<string,number>();
  for(const edge of graph.edges){const other=edge.from===node.id?edge.to:edge.to===node.id?edge.from:undefined;if(other===undefined)continue;const anchor=anchors[other];if(anchor.moduleId&&valid.has(anchor.moduleId)&&anchor.section===node.section)candidates.set(anchor.moduleId,(candidates.get(anchor.moduleId)||0)+1);}
  // Multi-hop unknown branches use the saved anchors in the same computed community.
  if(!candidates.size)for(const anchor of anchors)if(anchor.group===node.group&&anchor.moduleId&&valid.has(anchor.moduleId))candidates.set(anchor.moduleId,(candidates.get(anchor.moduleId)||0)+1);
  const ranked=[...candidates].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  if(ranked.length&&(ranked.length===1||ranked[0][1]>ranked[1][1])){node.moduleId=ranked[0][0];node.moduleInferred=true;}
 }
 const keys=new Map<string,number>(),groupNames:string[]=[];
 for(const node of nodes){const module=modules.find(m=>m.id===node.moduleId),key=module?'module:'+module.id:'auto:'+node.group;if(!keys.has(key)){keys.set(key,groupNames.length);groupNames.push(module?.name||'Без модуля · '+graph.groupNames[node.group]);}node.group=keys.get(key)!;}
 return {...graph,nodes,groupNames};
}
/** One-time seed. No unknown-address labels are fabricated. Existing valid assignments are preserved. */
export function seedProjectModules(labels:Label[],snapshot:Snapshot,graph:GeneralGraph,existing:ProjectModule[]=[]){
 const modules=[...existing],assignment=new Map<string,string>(),active=visibleLabels(labels,snapshot);
 const canonical=new Map<number,Label>();for(const l of active)if(l.space==='cpu'&&l.type==='PROC')canonical.set(l.address,l);
 for(let group=0;group<graph.groupNames.length;group++){
  const members=graph.nodes.filter(n=>n.group===group),known=members.map(n=>canonical.get(n.address)).filter((l):l is Label=>!!l);
  if(!known.length)continue;
  const retained=known.map(l=>modules.find(m=>m.id===l.moduleId)).find(Boolean);
  const id=retained?.id||'module-'+known[0].id;
  let name=graph.groupNames[group];
  const names:Record<string,string>={PARSE_COMMAND_LINE:'Разбор команд и текстовые преобразования',DECODE_Z80_OPCODE:'Декодирование Z80 и построение строк',DEFINE_OR_REASSIGN_SYMBOL:'Символы, типы данных и настройки дизассемблера',RUN_DISASSEMBLY_PASSES:'Проходы дизассемблера и форматирование листинга',DUMP_MEMORY_WITH_PAGING:'Дамп памяти, диапазоны и упакованный текст',BUFFER_INPUT_AND_CLEAR:'Ввод команд и выбор обработчика',OUTPUT_INPUT_CYCLE:'Цикл команд и консольный вывод',SELECTED_OPERATION_HANDLER:'Выполнение операций и запись файла'};
  for(const [symbol,title] of Object.entries(names))if(known.some(l=>l.name===symbol)){name='Программа · '+title;break;}
  if(members[0].section!=='program')name=labelSections.find(s=>s.id===members[0].section)?.name||name;
  if(name.endsWith('Без связей'))name='Программа · Настройки и вспомогательные операции';
  if(!retained)modules.push({id,name,description:'Процедуры и связанные данные. Первоначальный состав выделен по статическим вызовам и переходам; его можно уточнить вручную.',color:moduleColors[group%moduleColors.length],section:members[0].section,origin:'graph',entryLabelId:known[0].id});
  for(const l of known)assignment.set(l.id,modules.some(m=>m.id===l.moduleId)?l.moduleId!:id);
 }
 const references=new Map<number,Set<string>>();
 for(const proc of active.filter(l=>l.type==='PROC'&&assignment.has(l.id)&&!l.extentUnknown))for(let a=proc.address;a<=proc.end;){const row=decode(snapshot.cpu,a);if(a+row.size-1>proc.end)break;const literal=/^LD (?:HL|DE|BC|IX|IY),\$?([0-9A-F]{4})$/.exec(row.text);const ref=instructionReference(row)||(literal?{address:parseInt(literal[1],16),kind:'memory'}:null);if(ref&&ref.kind!=='branch'){const set=references.get(ref.address)||new Set<string>();set.add(assignment.get(proc.id)!);references.set(ref.address,set);}a+=row.size;}
 const fallback=(l:Label)=>{const section=labelSection(l,snapshot),name=(labelSections.find(s=>s.id===section)?.name||'Прочее')+' · Общие данные и служебные метки';let m=modules.find(m=>m.id==='module-shared-'+section);if(!m){m={id:'module-shared-'+section,name,description:'Метки раздела без однозначной принадлежности к функциональному модулю.',color:'#8e9db1',section,origin:'graph'};modules.push(m);}return m.id;};
 const updated=labels.map(l=>{
  if(modules.some(m=>m.id===l.moduleId))return l;
  let id=assignment.get(l.id)||labelModule(l,labels,modules)?.id;
  if(!id){const owner=labels.filter(p=>p.type==='PROC'&&scopeKey(p)===scopeKey(l)&&p.address<=l.address&&p.end>=l.end&&assignment.has(p.id)).sort((a,b)=>(a.end-a.address)-(b.end-b.address))[0];if(owner)id=assignment.get(owner.id);}
  if(!id&&active.some(a=>a.id===l.id)){const refs=new Set<string>();for(const [a,ids] of references)if(a>=l.address&&a<=l.end)for(const value of ids)refs.add(value);if(refs.size===1)id=[...refs][0];}
  return {...l,moduleId:id||fallback(l)};
 });
 return {modules,labels:updated};
}
/** Save the visible proposed group's members; addresses without labels remain explicit anchors. */
export function saveGraphModule(graph:GeneralGraph,group:number,labels:Label[],modules:ProjectModule[],module:ProjectModule){
 const members=graph.nodes.filter(n=>n.group===group),labelIds=new Set(members.map(n=>n.labelId).filter(Boolean));
 if(!members.length)throw Error('Группа больше не существует');
 const anchors=members.filter(n=>!n.labelId).map(n=>({address:n.address,space:'cpu' as const,memoryScope:n.memoryScope,kind:n.kind}));
 const roots=labels.filter(l=>labelIds.has(l.id)&&['PROC','AREA'].includes(l.type));
 const updated=labels.map(l=>labelIds.has(l.id)||(!modules.some(m=>m.id===l.moduleId)&&roots.some(root=>scopeKey(root)===scopeKey(l)&&root.address<=l.address&&root.end>=l.end))?{...l,moduleId:module.id}:l);
 return {modules:[...modules.filter(m=>m.id!==module.id),{...module,anchors}],labels:updated};
}
/** Count distinct reference sites, rather than counting rendered edges or runtime executions. */
export function graphPriorities(graph:GeneralGraph,limit=10){
 const sites=graph.nodes.map(()=>new Set<string>());
 for(const e of graph.edges){for(const site of e.sites?.length?e.sites:[graph.nodes[e.from].address])sites[e.to].add(e.from+':'+site);}
 return graph.nodes.filter(n=>n.documented===false&&sites[n.id].size>0).map(n=>({id:n.id,count:sites[n.id].size})).sort((a,b)=>b.count-a.count||graph.nodes[a.id].address-graph.nodes[b.id].address).slice(0,limit);
}
