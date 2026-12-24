import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('DEFSTR selects string defaults for scalars and arrays', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText([
    '10 DEFSTR A-C:A="OK":B=A+"!":DIM C(1):C(1)="Z":A%=7',
    '20 POKE &HC100,LEN(A):POKE &HC101,LEN(B):POKE &HC102,ASC(C(1)):POKE &HC103,A%',
    '30 POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],...m.state.MEM.slice(0xc100,0xc104)],[1,2,3,90,7]);
});

test('DEFINT overrides a previous DEFSTR default', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 DEFSTR A:DEFINT A:A=7\n20 POKE &HC100,A:POKE &HC1F0,1:END');
  m.run({maxStatements:100});assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100]],[1,7]);
});
