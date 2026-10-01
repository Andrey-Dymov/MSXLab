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

const normalized=parse(JSON.stringify({analysis:'Итог',labels:[
{...good,address:'$8000',end:'0x8002',name:'read_byte'},
{...good,address:'0x8004',end:'$8006',name:'a'},
{...good,address:'8008',end:'8009',name:'_'},
{...good,address:'8010',name:'READ_BYTE'}]}));
assert.deepEqual(normalized.suggestions.map(s=>[s.address,s.end,s.name]),[[0x8000,0x8002,'READ_BYTE'],[0x8004,0x8006,'A'],[0x8008,0x8009,'_']]);
assert.equal(normalized.diagnostics[0].code,'duplicate_name');
assert.equal(normalized.diagnostics[0].address,'8010');
const rejects=parse(JSON.stringify({analysis:'Итог',labels:[
{...good,address:'$ZZZZ',name:'BAD_ADDRESS'},
{...good,name:'bad-name'},
{...good,name:'MISSING_DESCRIPTION',description:''},
{...good,name:'BAD_TYPE',type:'UNKNOWN'},
{...good,name:'BAD_ROLE',role:'action'},
{...good,name:'BAD_END',end:'0xZZZZ'},
{...good,name:'BACKWARDS',end:'8000'},
{...good,name:'NO_END',role:'group',type:'AREA'}]}));
assert.deepEqual(rejects.diagnostics.map(d=>d.code),['invalid_address','invalid_name','missing_description','invalid_type','invalid_role','invalid_range','invalid_range','invalid_range','empty_labels']);
assert.equal(rejects.diagnostics[0].name,'BAD_ADDRESS');
const malformed=parse('plain text '+ 'x'.repeat(3000));
assert.equal(malformed.diagnostics[0].code,'invalid_json');
assert.equal(malformed.responsePreview.length,2000);assert.equal(malformed.responseChars,3011);
assert.throws(()=>parse('{"labels":[]}'),error=>error.code==='missing_analysis'&&error.diagnostics[0].code==='missing_analysis'&&error.responsePreview==='{"labels":[]}');
assert.throws(()=>parse('null'),error=>error.code==='invalid_result');
assert.deepEqual(parse('{"analysis":"ok"}').diagnostics.map(d=>d.code),['missing_labels','empty_labels']);
console.log('PASS normalized names, address ranges and rejection diagnostics');
