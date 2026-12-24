import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('FOR preserves both statements of the chosen IF ELSE branch', () => {
  const machine = createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 FOR I=0 TO 3',
    '20 IF I MOD 2=0 THEN A=I+10:B=A+20 ELSE A=I+40:B=A+30',
    '30 POKE &HC1F1+I,A:POKE &HC1F5+I,B',
    '40 NEXT I',
    '50 POKE &HC1F9,I:POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual(Array.from(machine.state.MEM.slice(0xc1f0,0xc1fa)),
    [1,10,41,12,43,30,71,32,73,4]);
});
