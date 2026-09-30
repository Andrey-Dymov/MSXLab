const assert=require('node:assert/strict'),{migrateLabels}=require('../electron/label-text.cjs');
const original=[{id:'p',name:'PROC',type:'PROC',space:'cpu',address:10,end:30,comment:'Обработка состояния клавиш'},
{id:'s',name:'Comment',type:'COMMENT',aiRole:'summary',space:'cpu',address:10,end:10,comment:'Полный итог с деталями.'},
{id:'a',name:'Action',type:'COMMENT',aiRole:'action',space:'cpu',address:10,end:12,comment:'Сохранение рабочих регистров'},
{id:'other',name:'Other',type:'COMMENT',aiRole:'summary',space:'cpu',address:40,end:40,comment:'Отдельный итог без процедуры'},
{id:'scope',name:'Scoped',type:'COMMENT',aiRole:'summary',space:'cpu',address:10,end:10,memoryScope:{primary:1,secondary:null},comment:'Другой слот'},
{id:'long',name:'Long',type:'LABEL',space:'cpu',address:60,end:60,comment:'Длинное старое описание с большим количеством слов должно быть полностью сохранено без потери информации'}];
const result=migrateLabels(original);
assert.equal(result.length,5);assert.equal(result[0].title,'Обработка состояния клавиш');
assert.equal(result[0].description,'Обработка состояния клавиш\n\nПолный итог с деталями.');
assert(result.some(l=>l.id==='a'));assert(result.some(l=>l.id==='scope'));assert(result.some(l=>l.id==='other'));
assert.equal(result.at(-1).title,'');assert.equal(result.at(-1).description,original.at(-1).comment);
assert.deepEqual(migrateLabels(result),result);assert.equal(original[0].description,undefined);
console.log('PASS lossless label fields, summary merge, scopes, action preservation and idempotence');
