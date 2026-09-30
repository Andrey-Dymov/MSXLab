const assert=require('node:assert/strict'),{parse}=require('../electron/label-names.cjs');
const good={names:[{name:'UPDATE_KEY_BUFFER',reason:'Обновление буфера клавиатуры'},{name:'REFRESH_KEY_STATE',reason:'Обновление текущего состояния клавиш'},{name:'HANDLE_NEW_KEYPRESS',reason:'Обработка нового нажатия клавиши'}]};
assert.equal(parse(JSON.stringify(good)).names.length,3);
assert.throws(()=>parse(JSON.stringify({names:[good.names[0],good.names[0],good.names[1]]})));
assert.throws(()=>parse(JSON.stringify({names:[{name:'bad name',reason:'Неверное имя'}]})));
assert.throws(()=>parse('text'));console.log('PASS three distinct valid rename choices');
