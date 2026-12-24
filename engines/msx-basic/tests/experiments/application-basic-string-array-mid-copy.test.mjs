import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MID$ changes copied string-array elements without changing their sources', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 DIM A$(1),B$(1)',
    '20 B$(0)="ABCD":B$(1)="EFGH":A$(0)=B$(0):A$(1)=B$(1)',
    '30 MID$(A$(0),1,1)="X":MID$(A$(0),2,1)="Y":MID$(A$(0),4,1)="Z"',
    '40 MID$(A$(1),1,1)="P":MID$(A$(1),3,1)="Q":MID$(A$(1),4,1)="R"',
    '50 FOR I=0 TO 1:FOR J=1 TO 4',
    '60 POKE &HC100+I*4+J-1,ASC(MID$(A$(I),J,1))',
    '70 POKE &HC110+I*4+J-1,ASC(MID$(B$(I),J,1))',
    '80 NEXT J,I:POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  const bytes=[machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc108),...machine.state.MEM.slice(0xc110,0xc118)];
  assert.deepEqual(bytes,[1,88,89,67,90,80,70,81,82,65,66,67,68,69,70,71,72]);
});
