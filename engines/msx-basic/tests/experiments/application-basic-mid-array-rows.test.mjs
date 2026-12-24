import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MID$ array rows use PAL positions and lengths for integer and fractional widths', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 DIM A$(1):A$(0)="ABCDEFG":A$(1)="1234567"',
    '20 FOR I=0 TO 63:POKE &HC100+I,0:NEXT I',
    '30 FOR K=0 TO 1:IF K=0 THEN W=3 ELSE W=2.5',
    '40 FOR I=0 TO 3:FOR J=0 TO 1:N=K*8+I*2+J',
    '50 T$=MID$(A$(J),1+I*W,W):POKE &HC100+4*N,LEN(T$)',
    '60 FOR C=1 TO 3',
    '70 IF C<=LEN(T$) THEN POKE &HC100+4*N+C,ASC(MID$(T$,C,1))',
    '80 NEXT C,J,I,K:POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:2000});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc140)], [1,
    3,65,66,67, 3,49,50,51, 3,68,69,70, 3,52,53,54,
    1,71,0,0, 1,55,0,0, 0,0,0,0, 0,0,0,0,
    2,65,66,0, 2,49,50,0, 2,67,68,0, 2,51,52,0,
    2,70,71,0, 2,54,55,0, 0,0,0,0, 0,0,0,0]);
});
