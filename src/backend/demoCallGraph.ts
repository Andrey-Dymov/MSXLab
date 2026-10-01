export type DemoPreset='modules'|'dense'|'tree';
export const demoGroups=['Ядро программы','Текст и команды','Данные и память','Видео и интерфейс','BIOS / BDOS'];
export interface DemoNode {id:number;name:string;title:string;group:number;named:boolean;address:number;type?:string;section?:string;moduleId?:string;moduleInferred?:boolean;kind?:'code'|'data';labelId?:string;memoryScope?:import('./types').MemoryScope;end?:number;documented?:boolean}
export interface DemoEdge {from:number;to:number;command:string;kind:'call'|'jp'|'jr'|'read'|'write'|'address';sites?:number[]}
export function demoCallGraph(preset:DemoPreset){
 const prefixes=['PROGRAM','TEXT','MEMORY','VIDEO','SYSTEM'];
 const actions=['ENTRY','PARSE','READ','WRITE','CHECK','FORMAT','COPY','SEARCH','UPDATE','DISPATCH'];
 const nodes:DemoNode[]=Array.from({length:100},(_,id)=>({id,group:Math.floor(id/20),named:id%5!==3,address:0x8000+id*32,name:id%5===3?'$'+(0x8000+id*32).toString(16).toUpperCase():prefixes[Math.floor(id/20)]+'_'+actions[id%10]+'_'+Math.floor(id/10),title:['Обработка команд','Чтение и проверка','Подготовка данных','Поиск и преобразование'][id%4]}));
 const edges:DemoEdge[]=[],keys=new Set<string>();
 const add=(from:number,to:number)=>{if(from===to||keys.has(from+':'+to))return;keys.add(from+':'+to);const n=(from*7+to)%5;edges.push({from,to,kind:n<3?'call':n===3?'jp':'jr',command:n<3?'CALL':n===3?'JP,NZ':'JR,Z'});};
 for(let i=1;i<100;i++)add(preset==='tree'?Math.floor((i-1)/3):i%20===0?0:Math.floor(i/20)*20+Math.floor((i%20-1)/3),i);
 if(preset!=='tree'){for(let i=1;i<100;i++){if(i%3===0)add(i,Math.floor(i/20)*20+(i+7)%20);if(i%11===0)add(i,(i+23)%100);}for(let g=1;g<5;g++)add(g*20,((g+1)%5)*20);}
 if(preset==='dense')for(let i=0;i<100;i++){add(i,(i*13+27)%100);add(i,(i+37)%100);}
 return {nodes,edges};
}
export function demoIncomingCounts(nodes:DemoNode[],edges:DemoEdge[]){
 const sources=nodes.map(()=>new Set<number>());
 for(const edge of edges)sources[edge.to].add(edge.from);
 return sources.map(s=>s.size);
}
export function demoGraphLayout(preset:DemoPreset){
 const {nodes,edges}=demoCallGraph(preset);return groupedGraphLayout(nodes,edges,demoGroups);
}
export function groupedGraphLayout(nodes:DemoNode[],edges:DemoEdge[],groupNames:string[],headerSpace:number[]=[]){
 const incoming=demoIncomingCounts(nodes,edges);
 const positions=nodes.map(()=>({x:0,y:0}));
 const sizes=groupNames.map((_,group)=>{
  const members=nodes.filter(n=>n.group===group).sort((a,b)=>incoming[a.id]-incoming[b.id]||a.id-b.id);
  const low=Math.min(...members.map(n=>incoming[n.id])),high=Math.max(...members.map(n=>incoming[n.id]));
  const placed:{x:number;y:number}[]=[];
  for(const n of members){
   // Fix x to the incoming degree. Resolve overlaps vertically, never mixing modules.
   const x=high===low?360:(incoming[n.id]-low)/(high-low)*720;
   let lane=0,y=0;
   do{y=(lane%2===0?lane/2:-(lane+1)/2)*66;lane++;}
   while(placed.some(p=>Math.abs(p.x-x)<360&&Math.abs(p.y-y)<64));
   positions[n.id]={x,y};placed.push({x,y});
  }
  const minY=Math.min(...placed.map(p=>p.y)),maxY=Math.max(...placed.map(p=>p.y));
  for(const n of members)positions[n.id].y-=minY;
  return {width:Math.max(...placed.map(p=>p.x))+300,height:maxY-minY+170+(headerSpace[group]||0)};
 });
 if(!nodes.length)return positions;
 const columns=Math.max(1,Math.ceil(Math.sqrt(groupNames.length)));
 const columnWidth=Math.max(...sizes.map(s=>s.width))+260,rowOffsets:number[]=[];let nextRow=0;
 for(let first=0;first<sizes.length;first+=columns){rowOffsets.push(nextRow);nextRow+=Math.max(...sizes.slice(first,first+columns).map(s=>s.height))+240;}
 for(const n of nodes){positions[n.id].x+=(n.group%columns)*columnWidth;positions[n.id].y+=rowOffsets[Math.floor(n.group/columns)]+(headerSpace[n.group]||0);}
 return positions;
}
export function demoGroupBounds(nodes:DemoNode[],positions:{x:number;y:number}[],groupNames=demoGroups,headerSpace:number[]=[]){
 return groupNames.map((name,group)=>{
  const members=nodes.filter(n=>n.group===group),xs=members.map(n=>positions[n.id].x),ys=members.map(n=>positions[n.id].y);
  const x=Math.min(...xs)-150,y=Math.min(...ys)-100-(headerSpace[group]||0);
  return {group,name,x,y,width:Math.max(...xs)+150-x,height:Math.max(...ys)+60-y,count:members.length};
 });
}
