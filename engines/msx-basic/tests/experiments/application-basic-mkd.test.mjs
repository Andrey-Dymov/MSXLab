import test from 'node:test';
import assert from 'node:assert/strict';
import {msxMkd} from '../../src/experiments/application-basic/port6502/msx-mkd.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MKD$ packs selected double-precision BCD values', () => {
  assert.deepEqual([...msxMkd(0)],[0,0,0,0,0,0,0,0]);
  assert.deepEqual([...msxMkd(-1.5)],[193,21,0,0,0,0,0,0]);
  assert.deepEqual([...msxMkd(0.125)],[64,18,80,0,0,0,0,0]);
});

test('MKD$ returns an eight-byte string in BASIC expressions', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 A$=MKD$(-1.5):POKE &HC100,LEN(A$)\n20 FOR I=1 TO 8:POKE &HC100+I,ASC(MID$(A$,I,1)):NEXT I\n30 POKE &HC1F0,1:END');
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],...m.state.MEM.slice(0xc100,0xc109)],[1,8,193,21,0,0,0,0,0,0]);
});
