// Validate model output before exposing proposals to the project editor.
module.exports = function parseAssemblyResult(raw) {
 const source=raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 let result;try{result=JSON.parse(source);}catch{return {text:raw,suggestions:[],warning:'Модель не вернула список меток в нужном формате. Анализ можно сохранить без меток.'};}
 if(typeof result.analysis!=='string'||!result.analysis.trim())throw Error('Модель вернула пустой анализ');
 const seen=new Set(),names=new Set(),suggestions=[];
 for(const item of Array.isArray(result.labels)?result.labels.slice(0,100):[]){
  if(!item||typeof item.address!=='string'||! /^(?:0x|\$)?[0-9a-f]{4}$/i.test(item.address)||typeof item.name!=='string'||! /^[A-Za-z_][A-Za-z0-9_]{0,63}$/.test(item.name)||typeof item.description!=='string'||!item.description.trim())continue;
  const address=parseInt(item.address.replace(/^(?:0x|\$)/i,''),16);
  if(seen.has(address)||names.has(item.name))continue;seen.add(address);names.add(item.name);
  suggestions.push({address,name:item.name,comment:item.description.trim().slice(0,2000)});
 }
 return {text:result.analysis,suggestions};
};
