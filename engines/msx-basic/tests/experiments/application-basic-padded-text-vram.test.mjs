import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('padded numeric text is converted to SCREEN 1 VRAM bytes like PAL', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 SCREEN 1',
    '20 FOR K=0 TO 1',
    '30 IF K=0 THEN N=0 ELSE N=42',
    '40 R$=STR$(N):T$=RIGHT$(R$,LEN(R$)-1):A$=STRING$(6-LEN(T$)," ")+T$',
    '50 FOR J=1 TO 6',
    '60 VPOKE &H1800+K*32+J-1,ASC(MID$(A$,J,1))-32',
    '70 POKE &HC100+K*6+J-1,VPEEK(&H1800+K*32+J-1)',
    '80 NEXT J,K:POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc10c)],
    [1,0,0,0,0,0,16,0,0,0,0,20,18]);
});
