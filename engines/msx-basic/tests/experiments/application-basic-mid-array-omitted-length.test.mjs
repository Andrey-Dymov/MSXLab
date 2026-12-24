import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MID$ without length changes only the selected string-array element', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 DIM A$(1):A$(0)="ABCDEF":A$(1)="GHIJKL"',
    '20 MID$(A$(0),2)="XYZ"',
    '30 MID$(A$(1),4)="12345"',
    '40 FOR I=0 TO 1:FOR J=1 TO 6',
    '50 POKE &HC100+I*6+J-1,ASC(MID$(A$(I),J,1))',
    '60 NEXT J,I:POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc10c)],
    [1,65,88,89,90,69,70,71,72,73,49,50,51]);
});
