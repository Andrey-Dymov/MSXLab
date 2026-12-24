import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function execute(bytes){
  const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('DATA.DAT',Uint8Array.from(bytes));
  const m=createMachine({...disk,dialect:'msx'});m.initialize();
  m.loadText('10 OPEN "DATA.DAT" FOR INPUT AS #1:ON ERROR GOTO 100\n20 INPUT #1,A:POKE &HC101,A:END\n100 POKE &HC100,ERR:END');
  m.run({maxStatements:100});return [...m.state.MEM.slice(0xc100,0xc102)];
}
test('numeric INPUT# rejects a bare LF after digits while accepting CRLF',()=>{
  assert.deepEqual(execute([49,48,10,50,48]),[5,0]);
  assert.deepEqual(execute([49,48,13,10,50,48]),[0,10]);
});
