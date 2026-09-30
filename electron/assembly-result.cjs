// Validate model output before exposing proposals to the project editor.
module.exports = function parseAssemblyResult(raw) {
 const source=raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 let result;try{result=JSON.parse(source);}catch{return {text:raw,suggestions:[],warning:'Модель не вернула список меток в нужном формате. Анализ можно сохранить без меток.'};}
 if(typeof result.analysis!=='string'||!result.analysis.trim())throw Error('Модель вернула пустой анализ');
 const seen=new Set(),names=new Set(),suggestions=[];
 const types=new Set('LABEL|PROC|AREA|COMMENT|DATA|DATA DB|DATA DW|DATA MSG|DATA DEC1|DATA DEC2|DATA SCR0|DATA SCR1|DATA SCR80|DATA BM1|DATA BM2|DATA BM2X|DATA BM4|DATA MSXHEADER|SCREEN|MUSIC'.split('|'));
 for(const item of Array.isArray(result.labels)?result.labels.slice(0,100):[]){
  if(!item||typeof item.address!=='string'||! /^(?:0x|\$)?[0-9a-f]{4}$/i.test(item.address)||typeof item.name!=='string'||! /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(item.name)||typeof item.description!=='string'||!item.description.trim())continue;
  const address=parseInt(item.address.replace(/^(?:0x|\$)/i,''),16);
  const type=item.type||'LABEL',role=item.role||'symbol';
  if(!types.has(type)||!['group','action','symbol'].includes(role))continue;
  if(role==='group'&&!['AREA','COMMENT'].includes(type)||role==='action'&&type!=='COMMENT')continue;
  const extentUnknown=type==='PROC'&&item.end==null;
  let end=address;
  if(item.end!=null){if(typeof item.end!=='string'||!/^[0-9a-f]{4}$/i.test(item.end))continue;end=parseInt(item.end,16);}
  if(end<address||role!=='symbol'&&item.end==null)continue;
  const key=[address,end,type,role].join(':');
  if(seen.has(key)||names.has(item.name))continue;seen.add(key);names.add(item.name);
  suggestions.push({address,end,type,role,extentUnknown,name:item.name,title:typeof item.title==='string'?item.title.trim().slice(0,500):item.description.trim().slice(0,500),description:item.description.trim().slice(0,20000),comment:item.description.trim().slice(0,20000),explanation:''});
 }
 return {text:result.analysis,...(typeof result.title==='string'?{title:result.title.trim().slice(0,500)}:{}),suggestions};
};
