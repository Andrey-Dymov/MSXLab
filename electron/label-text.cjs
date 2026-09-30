function migrateLabels(labels){
 const converted=labels.map(label=>({...label,title:label.title??(!label.comment.includes('\n')&&label.comment.trim().split(/\s+/).length<=8?label.comment.trim():''),description:label.description??label.comment}));
 const removed=new Set();
 for(const summary of converted.filter(l=>l.type==='COMMENT'&&l.aiRole==='summary')){
  const scope=l=>JSON.stringify(l.memoryScope?{primary:l.memoryScope.primary,secondary:l.memoryScope.secondary??null,bank:l.memoryScope.bank??null}:null);
  const roots=converted.filter(l=>['PROC','AREA'].includes(l.type)&&l.address===summary.address&&l.space===summary.space&&scope(l)===scope(summary));
  if(roots.length!==1)continue;
  const root=roots[0],text=summary.description.trim();
  if(text&&!root.description.includes(text))root.description=[root.description,text].filter(Boolean).join('\n\n');
  root.comment=root.description;
  removed.add(summary.id);
 }
 return converted.filter(l=>!removed.has(l.id));
}
module.exports={migrateLabels};
