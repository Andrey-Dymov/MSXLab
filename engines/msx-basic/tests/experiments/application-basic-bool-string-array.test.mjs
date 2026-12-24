import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('comparison-derived byte strings and array concatenation match PAL', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 DIM A$(1):FOR I=-2 TO 1',
    '20 T=5+I*(I<0):N=1 AND T',
    '30 A$(N)="X"+CHR$(T)+STRING$(3,T+10)+"Z"',
    '40 POKE &HC100+(I+2)*3,N:POKE &HC101+(I+2)*3,LEN(A$(N))',
    '50 POKE &HC102+(I+2)*3,ASC(MID$(A$(N),2,1)):NEXT I',
    '60 B$=A$(0)+A$(1):POKE &HC10C,LEN(B$)',
    '70 FOR J=1 TO LEN(B$):POKE &HC10C+J,ASC(MID$(B$,J,1)):NEXT J',
    '80 POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc119)],
    [1,1,6,7,0,6,6,1,6,5,1,6,5,12,88,6,16,16,16,90,88,5,15,15,15,90]);
});
