import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('hexadecimal substrings convert to VRAM bytes like PAL', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();
  machine.loadText([
    '10 SCREEN 2:A$="000F80FF1G"',
    '20 FOR I=0 TO 4',
    '30 VPOKE 512+I,VAL("&H"+MID$(A$,I*2+1,2))',
    '40 POKE &HC100+I,VPEEK(512+I)',
    '50 NEXT I:POKE &HC1F0,1:END',
  ].join('\n'));
  machine.run({maxStatements:500});
  assert.deepEqual([machine.state.MEM[0xc1f0],...machine.state.MEM.slice(0xc100,0xc105)],
    [1,0,15,128,255,1]);
});
