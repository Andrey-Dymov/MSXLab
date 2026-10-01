// Validate model output before exposing proposals to the project editor.
module.exports = function parseAssemblyResult(raw) {
 const response=typeof raw==='string'?raw:'',source=response.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 const diagnostics=[],metadata={responsePreview:response.slice(0,2000),responseChars:response.length};
 const reject=(code,reason,item)=>diagnostics.push({code,reason,...(typeof item?.address==='string'?{address:item.address.slice(0,32)}:{}),...(typeof item?.name==='string'?{name:item.name.slice(0,128)}:{})});
 const fail=(code,message)=>{reject(code,message);const error=Error(message);Object.assign(error,{code,diagnostics,...metadata});throw error;};
 let result;try{result=JSON.parse(source);}catch{reject('invalid_json','Ответ модели не является корректным JSON');return {text:response,suggestions:[],warning:'Модель не вернула список меток в нужном формате. Анализ можно сохранить без меток.',diagnostics,...metadata};}
 if(!result||typeof result!=='object'||Array.isArray(result))fail('invalid_result','Модель вернула анализ в неверном формате');
 if(typeof result.analysis!=='string'||!result.analysis.trim())fail('missing_analysis','Модель вернула пустой анализ');
 const seen=new Set(),names=new Set(),suggestions=[];
 const types=new Set('LABEL|PROC|AREA|COMMENT|DATA|DATA DB|DATA DW|DATA MSG|DATA DEC1|DATA DEC2|DATA SCR0|DATA SCR1|DATA SCR80|DATA BM1|DATA BM2|DATA BM2X|DATA BM4|DATA MSXHEADER|SCREEN|MUSIC'.split('|'));
 const hex=value=>typeof value==='string'&&/^(?:0x|\$)?[0-9a-f]{4}$/i.test(value)?parseInt(value.replace(/^(?:0x|\$)/i,''),16):null;
 if(!Array.isArray(result.labels))reject('missing_labels','В ответе нет списка меток');
 if(Array.isArray(result.labels)&&result.labels.length>100)reject('too_many_labels','Обработаны только первые 100 предложенных меток');
 for(const item of Array.isArray(result.labels)?result.labels.slice(0,100):[]){
  if(!item||typeof item!=='object'){reject('invalid_label','Запись метки должна быть объектом',item);continue;}
  const address=hex(item.address);
  if(address===null){reject('invalid_address','Адрес должен содержать четыре шестнадцатеричные цифры с необязательным префиксом $ или 0x',item);continue;}
  const name=typeof item.name==='string'?item.name.trim().toUpperCase():'';
  if(!/^[A-Z_][A-Z0-9_]{0,63}$/.test(name)){reject('invalid_name','Имя должно содержать 1–64 латинских символа, цифры или подчёркивания и начинаться с буквы или подчёркивания',item);continue;}
  if(typeof item.description!=='string'||!item.description.trim()){reject('missing_description','У метки отсутствует описание',item);continue;}
  const type=item.type||'LABEL',role=item.role||'symbol';
  if(!types.has(type)){reject('invalid_type','Неизвестный тип метки',item);continue;}
  if(!['group','action','symbol'].includes(role)||role==='group'&&!['AREA','COMMENT'].includes(type)||role==='action'&&type!=='COMMENT'){reject('invalid_role','Роль метки не соответствует её типу',item);continue;}
  const extentUnknown=type==='PROC'&&item.end==null;
  const end=item.end==null?address:hex(item.end);
  if(end===null||end<address||role!=='symbol'&&item.end==null){reject('invalid_range','Конец диапазона должен быть корректным адресом не меньше начала; для группы или действия диапазон обязателен',item);continue;}
  const key=[address,end,type,role].join(':');
  if(seen.has(key)){reject('duplicate_label','Повторная метка того же диапазона, типа и роли',item);continue;}
  if(names.has(name)){reject('duplicate_name','Имя повторяется в ответе модели',item);continue;}
  seen.add(key);names.add(name);
  suggestions.push({address,end,type,role,extentUnknown,name,title:typeof item.title==='string'?item.title.trim().slice(0,500):item.description.trim().slice(0,500),description:item.description.trim().slice(0,20000),comment:item.description.trim().slice(0,20000),explanation:''});
 }
 if(!suggestions.length)reject('empty_labels','В ответе нет допустимых меток');
 return {text:result.analysis,...(typeof result.title==='string'?{title:result.title.trim().slice(0,500)}:{}),suggestions,diagnostics,...metadata};
};
