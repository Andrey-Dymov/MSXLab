import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('sparse ON targets match PAL for selectors 0 through 8', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '5 ON ERROR GOTO 500',
    '10 FOR I=0 TO 8:A=0:B=0',
    '30 ON I GOTO ,,100,,,,200',
    '40 GOTO 250',
    '100 A=3:GOTO 250',
    '200 A=7',
    '250 POKE &HC100+I,A',
    '270 ON I GOSUB ,,300,,,,400',
    '280 POKE &HC110+I,B',
    '290 NEXT I:POKE &HC1F0,1:END',
    '300 B=3:RETURN',
    '400 B=7:RETURN',
    '500 POKE &HC120+I,ERR:POKE &HC130+I,ERL/10:RESUME NEXT',
  ].join('\n'));
  machine.run({maxStatements:500});
  const result=[machine.state.MEM[0xc1f0],...[0xc100,0xc110,0xc120,0xc130]
    .flatMap(base=>Array.from({length:9},(_,i)=>machine.state.MEM[base+i]))];
  assert.deepEqual(result,[1,0,0,0,3,0,0,0,7,0,0,0,0,3,0,0,0,7,0,
    0,2,2,0,2,2,2,0,0,0,27,27,0,27,27,27,0,0]);
});
