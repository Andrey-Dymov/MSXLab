const assert=require('node:assert/strict'),parse=require('../electron/assembly-result.cjs');
const good={address:'BDB8',name:'WORK_AREA_LIMIT',description:'Предположительно, предел памяти.'};
const result=parse(JSON.stringify({analysis:'Разбор',labels:[good,good,{...good,address:'10000'},{...good,address:'8000',name:'bad name'},null]}));
assert.equal(result.text,'Разбор');assert.deepEqual(result.suggestions,[{address:0xbdb8,name:good.name,comment:good.description}]);
assert.equal(parse('```json\n'+JSON.stringify({analysis:'Разбор',labels:[]})+'\n```').text,'Разбор');
assert.equal(parse('обычный текст').suggestions.length,0);
assert.ok(parse('обычный текст').warning);
assert.throws(()=>parse('{"labels":[]}'));
console.log('PASS assembly response validation');
