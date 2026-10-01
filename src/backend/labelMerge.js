export function labelAddressKey(label){
 const scope=label.memoryScope;
 return JSON.stringify([label.space,label.address,scope?[scope.primary,scope.secondary??null,scope.bank??null]:null]);
}
export function labelTypePriority(type){
 if(type==='PROC')return 50;
 if(/^(DATA(?: |$)|SCREEN$|MUSIC$)/.test(type))return 40;
 if(type==='AREA')return 30;
 if(type==='LABEL')return 20;
 return 10;
}
const rolePriority=label=>label.aiRole==='group'?3:label.aiRole==='summary'?2:1;
const hex=n=>n.toString(16).toUpperCase().padStart(4,'0');
/** A single visible record per address in each memory space and physical scope. */
export function mergeSameAddressLabels(labels){
 const groups=new Map();
 for(const label of labels){const key=labelAddressKey(label);groups.set(key,[...(groups.get(key)||[]),label]);}
 return [...groups.values()].map(group=>{
  if(group.length===1)return group[0];
  const ranked=[...group].sort((a,b)=>labelTypePriority(b.type)-labelTypePriority(a.type)||rolePriority(b)-rolePriority(a)||(b.end-b.address)-(a.end-a.address));
  const winner=ranked[0];
  const title=winner.title||ranked.find(l=>l.aiRole==='group'&&l.title)?.title||ranked.find(l=>l.title)?.title||'';
  const paragraphs=[winner.description??winner.comment??''];
  for(const label of ranked.slice(1)){
   const description=label.description??label.comment??'';
   if(!description||paragraphs.some(p=>p.includes(description)))continue;
   paragraphs.push((label.title||label.name)+' · $'+hex(label.address)+(label.end!==label.address?'–$'+hex(label.end):'')+'\n'+description);
  }
  const {mergedAnnotations:winnerSources,...originalWinner}=winner;
  const sources=[...(winnerSources||[originalWinner]),...ranked.slice(1).flatMap(label=>{const {mergedAnnotations,...source}=label;return [source,...(mergedAnnotations||[])];})];
  const mergedAnnotations=[...new Map(sources.map(source=>[JSON.stringify(source),source])).values()];
  // Comments do not establish a procedure's exit or a data object's width.
  const end=['COMMENT','LABEL','AREA'].includes(winner.type)?Math.max(...ranked.map(l=>l.end)):winner.end;
  const description=paragraphs.filter(Boolean).join('\n\n');
  return {...winner,moduleId:winner.moduleId||ranked.find(l=>l.moduleId)?.moduleId,title,end,description,comment:description,aiRole:winner.type==='COMMENT'?winner.aiRole||'action':winner.type==='AREA'?'group':'symbol',mergedAnnotations};
 });
}
