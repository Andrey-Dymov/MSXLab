import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

test('LOC counts full output buffers written after APPEND opens a file',()=>{
  const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});
  disk.importFile('DATA.DAT',Uint8Array.of(65));
  const m=createMachine({...disk,dialect:'msx'});m.initialize();
  m.loadText('10 OPEN "DATA.DAT" FOR APPEND AS #1:POKE &HC100,LOC(1)\n20 PRINT #1,STRING$(255,65);:POKE &HC101,LOC(1)/256\n30 PRINT #1,"B";:POKE &HC102,LOC(1)/256:CLOSE #1:END');
  m.run({maxStatements:100});
  assert.deepEqual([...m.state.MEM.slice(0xc100,0xc103)],[0,0,1]);
});
