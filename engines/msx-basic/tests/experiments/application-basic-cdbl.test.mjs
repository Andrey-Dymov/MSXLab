import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('CDBL converts selected numeric expressions', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText([
    '10 A=CDBL(-1.5):B=CDBL(0.125)',
    '20 POKE &HC100,-(A=-1.5):POKE &HC101,-(B=0.125):POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100],m.state.MEM[0xc101]],[1,1,1]);
});
