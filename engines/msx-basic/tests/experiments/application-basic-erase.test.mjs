import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('ERASE releases selected arrays and preserves other arrays', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText([
    '10 DIM A(1),B$(1),C(1):A(0)=3:B$(0)="Z":C(1)=9',
    '20 ERASE A,B$',
    '30 DIM A(1),B$(1)',
    '40 POKE &HC100,A(0):POKE &HC101,LEN(B$(0)):POKE &HC102,C(1)',
    '50 POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],...m.state.MEM.slice(0xc100,0xc103)],[1,0,0,9]);
});

test('ERASE of a nonexistent array raises error 5', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 ON ERROR GOTO 100\n20 ERASE Q\n30 END\n100 POKE &HC100,ERR:POKE &HC1F0,1:END');
  m.run({maxStatements:100});
  assert.equal(m.state.MEM[0xc1f0],1);assert.equal(m.state.MEM[0xc100],5);
});
