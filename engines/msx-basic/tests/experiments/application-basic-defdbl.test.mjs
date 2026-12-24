import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('DEFDBL restores the numeric default after DEFSTR and DEFINT', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText([
    '10 DEFSTR A-C:A="Z":DEFINT D',
    '20 DEFDBL A-C,D:A=1.5:B=2.5:C=3.5:D=4.5',
    '30 POKE &HC100,-(A=1.5):POKE &HC101,-(B=2.5):POKE &HC102,-(D=4.5)',
    '40 POKE &HC103,LEN(A$):POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],...m.state.MEM.slice(0xc100,0xc104)],[1,1,1,1,1]);
});
