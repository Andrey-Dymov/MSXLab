import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

test('mixed nested FOR and reused variable match MSX1 PAL', () => {
  const lines = [
    '10 S=0:FOR I%=1 TO 2:FOR J=1 TO 3:S=S+1:NEXT J,I%',
    '20 POKE &HC1F1,S:POKE &HC1F2,I%:POKE &HC1F3,J',
    '30 T=0:FOR A=1 TO 2:FOR B%=1 TO 3:T=T+1:NEXT B%,A',
    '40 POKE &HC1F4,T:POKE &HC1F5,A:POKE &HC1F6,B%',
    '50 ON ERROR GOTO 100:U=0:FOR K=1 TO 2:FOR K=3 TO 4:U=U+1:NEXT K,K',
    '60 POKE &HC1F7,U:POKE &HC1F8,K:POKE &HC1F9,255:GOTO 110',
    '100 POKE &HC1F7,U:POKE &HC1F8,K:POKE &HC1F9,ERR:POKE &HC1FA,ERL',
    '110 POKE &HC1F0,1:END',
  ];
  const app = createMachine({ dialect: 'msx' });
  app.initialize();
  app.loadText(lines.join('\n'));
  app.run({ maxStatements: 1000 });
  assert.deepEqual(Array.from({ length: 11 }, (_, i) => app.state.MEM[0xc1f0 + i]),
    [1, 6, 3, 4, 6, 3, 4, 2, 6, 255, 0]);
});
