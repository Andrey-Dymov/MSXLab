import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('unextended MSX ATTR$ reports error 5 for observed argument forms',()=>{
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 ON ERROR GOTO 300\n20 A$=ATTR$(0)\n30 A$=ATTR$("A")\n40 A$=ATTR$()\n50 END\n300 POKE &HC110+((ERL-20)/10),ERR:RESUME NEXT');
  m.run({maxStatements:100});
  assert.deepEqual([...m.state.MEM.slice(0xc110,0xc113)],[5,5,5]);
});
