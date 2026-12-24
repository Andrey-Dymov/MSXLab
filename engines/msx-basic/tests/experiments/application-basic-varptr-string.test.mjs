import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('VARPTR string-array descriptor addresses the actual bytes', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText([
    '10 P=0:Q=0:DIM B$(1):B$(0)="ABC"',
    '20 P=VARPTR(B$(0)):Q=PEEK(P+1)+256*PEEK(P+2)',
    '30 POKE Q,90:POKE &HC100,PEEK(P):POKE &HC101,ASC(B$(0))',
    '40 POKE &HC1F0,1:END',
  ].join('\n'));
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100],m.state.MEM[0xc101]],[1,3,90]);
});

test('VARPTR does not expose incompatible numeric or channel layouts', () => {
  for(const [arg,message] of [['X',/формат числовых переменных/],['#1',/адреса файловых каналов/]]) {
    const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 A=VARPTR(${arg}):END`);
    assert.throws(()=>m.run({maxStatements:100}),message);
  }
});
