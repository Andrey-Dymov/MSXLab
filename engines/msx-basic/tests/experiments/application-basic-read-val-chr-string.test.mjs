import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('READ, VAL, CHR$, concatenation and RESTORE preserve bytes like PAL', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 B$="":FOR I=1 TO 4:READ A$:B$=B$+CHR$(VAL(A$)):NEXT I',
    '20 POKE &HC100,LEN(B$):FOR I=1 TO LEN(B$):POKE &HC100+I,ASC(MID$(B$,I,1)):NEXT I',
    '30 RESTORE 200:READ A$,C$:POKE &HC105,VAL(A$)+1:POKE &HC106,VAL(C$)+1',
    '40 POKE &HC1F0,1:END',
    '200 DATA 0,1,127,255',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc107)],
    [1,4,0,1,127,255,1,2]);
});
