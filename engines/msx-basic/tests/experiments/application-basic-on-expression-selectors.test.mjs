import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('ON GOTO evaluates MOD and addition before selecting a branch', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '5 ON ERROR GOTO 500',
    '10 FOR I=0 TO 6:A=0',
    '20 ON I MOD 5 GOTO 100,110,120,130,140',
    '30 POKE &HC100+I,A:NEXT I',
    '40 FOR J=-1 TO 3:A=0',
    '50 ON J+1 GOTO 200,210,220',
    '60 POKE &HC110+J+1,A:NEXT J',
    '70 POKE &HC1F0,1:END',
    '100 A=11:GOTO 30', '110 A=22:GOTO 30', '120 A=33:GOTO 30',
    '130 A=44:GOTO 30', '140 A=55:GOTO 30',
    '200 A=66:GOTO 60', '210 A=77:GOTO 60', '220 A=88:GOTO 60',
    '500 POKE &HC1F1,ERR:POKE &HC1F2,ERL/10:POKE &HC1F0,2:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  const bytes=[...Array.from({length:3},(_,i)=>machine.state.MEM[0xc1f0+i]),
    ...Array.from({length:7},(_,i)=>machine.state.MEM[0xc100+i]),
    ...Array.from({length:5},(_,i)=>machine.state.MEM[0xc110+i])];
  assert.deepEqual(bytes,[1,0,0,0,11,22,33,44,0,11,0,66,77,88,0]);
});
