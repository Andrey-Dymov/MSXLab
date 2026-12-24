import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('indirect array reads, writes and copies match PAL', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 DIM A(5),B(5),C(5)',
    '20 A(0)=17:A(2)=23:A(5)=31:B(0)=0:B(1)=2:B(2)=5',
    '30 C(0)=A(B(0)):C(1)=A(B(1)):C(2)=A(B(2))',
    '40 A(B(1))=A(B(1))+4',
    '50 C(B(1)+1)=A(2):C(4)=A(0)+A(5)',
    '60 FOR I=0 TO 4:POKE &HC100+I,C(I):NEXT I',
    '70 POKE &HC105,A(2):POKE &HC106,B(1):POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc107)],
    [1,17,23,31,27,48,27,2]);
});
