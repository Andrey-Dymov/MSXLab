import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('CSNG converts selected values to six decimal digits', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText([
    '10 A=CSNG(-1.5):B=CSNG(1234567)',
    '20 POKE &HC100,-(A=-1.5):POKE &HC101,-(B=1234570):POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100],m.state.MEM[0xc101]],[1,1,1]);
});
