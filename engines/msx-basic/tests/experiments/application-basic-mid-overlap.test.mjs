import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('overlapping MID$ assignments read the source before writing', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 A$="ABCDEF":MID$(A$,2,3)=MID$(A$,1,3)',
    '20 FOR I=1 TO 6:POKE &HC100+I-1,ASC(MID$(A$,I,1)):NEXT I',
    '30 A$="ABCDEF":MID$(A$,1,3)=MID$(A$,2,3)',
    '40 FOR I=1 TO 6:POKE &HC106+I-1,ASC(MID$(A$,I,1)):NEXT I',
    '50 DIM B$(1):B$(0)="ABCDEF":B$(1)="ABCDEF"',
    '60 MID$(B$(0),2,3)=MID$(B$(0),1,3)',
    '70 MID$(B$(1),1,3)=MID$(B$(1),2,3)',
    '80 FOR I=0 TO 1:FOR J=1 TO 6:POKE &HC10C+I*6+J-1,ASC(MID$(B$(I),J,1)):NEXT J,I',
    '90 POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  const bytes=[machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc118)];
  assert.deepEqual(bytes,[1,65,65,66,67,69,70,66,67,68,68,69,70,
    65,65,66,67,69,70,66,67,68,68,69,70]);
});
