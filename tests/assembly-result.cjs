const assert=require('node:assert/strict'),parse=require('../electron/assembly-result.cjs');
const good={address:'BDB8',name:'WORK_AREA_LIMIT',description:'Предположительно, предел памяти.'};
const result=parse(JSON.stringify({analysis:'Разбор',labels:[good,good,{...good,address:'10000'},{...good,address:'8000',name:'bad name'},null]}));
assert.equal(result.text,'Разбор');assert.equal(result.suggestions[0].address,0xbdb8);assert.equal(result.suggestions[0].type,'LABEL');
assert.equal(parse('```json\n'+JSON.stringify({analysis:'Разбор',labels:[]})+'\n```').text,'Разбор');
assert.equal(parse('обычный текст').suggestions.length,0);
assert.ok(parse('обычный текст').warning);
assert.throws(()=>parse('{"labels":[]}'));
console.log('PASS assembly response validation');

const typed=parse(JSON.stringify({analysis:'Итог',labels:[
{...good,address:'8774',type:'PROC',end:null},
{...good,address:'8714',end:'871F',name:'GROUP',type:'AREA',role:'group'},
{...good,address:'8714',end:'8717',name:'ACTION',type:'COMMENT',role:'action'},
{...good,address:'8800',end:'8700',name:'INVALID',type:'PROC'},
{...good,address:'8000',name:'WRONG',type:'BOGUS'}]}));
assert.equal(typed.suggestions.length,3);assert.equal(typed.suggestions[0].extentUnknown,true);
assert.equal(typed.suggestions[2].end,0x8717);
const separated=parse(JSON.stringify({title:'Проверка состояния экрана',analysis:'Сравнивает режим и возвращает флаги.',labels:[{...good,title:'Граница рабочей области',description:'Хранит адрес верхней границы для дальнейшей обработки.'}]}));
assert.equal(separated.title,'Проверка состояния экрана');assert.equal(separated.suggestions[0].title,'Граница рабочей области');assert.equal(separated.suggestions[0].description,'Хранит адрес верхней границы для дальнейшей обработки.');

const internalGroup=parse(JSON.stringify({analysis:'Итог',labels:[{...good,type:'COMMENT',role:'group',end:'BDBF'}]}));assert.equal(internalGroup.suggestions[0].type,'COMMENT');assert.equal(internalGroup.suggestions[0].role,'group');
