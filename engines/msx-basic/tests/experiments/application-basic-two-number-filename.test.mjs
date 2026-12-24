import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('filename from two converted numbers matches PAL', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 FOR I=0 TO 19:POKE &HC100+I,0:NEXT I',
    '20 FOR K=0 TO 1',
    '30 IF K=0 THEN X=0:Y=9 ELSE X=12:Y=3',
    '40 A$=STR$(X):A$=RIGHT$(A$,LEN(A$)-1)',
    '50 B$=STR$(Y):B$=RIGHT$(B$,LEN(B$)-1)',
    '60 F$="R"+A$+"-"+B$+".D":POKE &HC100+K*10,LEN(F$)',
    '70 FOR J=1 TO LEN(F$):POKE &HC100+K*10+J,ASC(MID$(F$,J,1)):NEXT J,K',
    '80 POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc114)],
    [1,6,82,48,45,57,46,68,0,0,0,7,82,49,50,45,51,46,68,0,0]);
});
