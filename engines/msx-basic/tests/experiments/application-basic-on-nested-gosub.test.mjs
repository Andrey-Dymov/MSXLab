import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('nested ON GOSUB resumes after each call, including zero selectors', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 FOR I=0 TO 3:A=0:B=0:C=0:J=I',
    '15 IF I=3 THEN J=0',
    '20 ON I GOSUB 100,200,100',
    '30 POKE &HC1F1+I,A:POKE &HC1F5+I,B:POKE &HC1F9+I,C',
    '40 NEXT I',
    '50 POKE &HC1F0,1:END',
    '100 A=10:ON J GOSUB 300,400:B=B+1:RETURN',
    '200 A=20:ON J GOSUB 300,400:B=B+2:RETURN',
    '300 B=30:C=1:RETURN',
    '400 B=40:C=2:RETURN',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual(Array.from(machine.state.MEM.slice(0xc1f0,0xc1fd)),
    [1,0,10,20,10,0,31,42,1,0,1,2,0]);
});
