import test from 'node:test';
import assert from 'node:assert/strict';
import {msxMks} from '../../src/experiments/application-basic/port6502/msx-mks.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MKS$ packs selected single-precision BCD values', () => {
  assert.deepEqual([...msxMks(0)],[0,0,0,0]);
  assert.deepEqual([...msxMks(-1.5)],[193,21,0,0]);
  assert.deepEqual([...msxMks(123456)],[70,18,52,86]);
  assert.deepEqual([...msxMks(0.125)],[64,18,80,0]);
});

test('MKS$ returns a four-byte string in BASIC expressions', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 A$=MKS$(-1.5):POKE &HC100,LEN(A$)\n20 FOR I=1 TO 4:POKE &HC100+I,ASC(MID$(A$,I,1)):NEXT I\n30 POKE &HC1F0,1:END');
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],...m.state.MEM.slice(0xc100,0xc105)],[1,4,193,21,0,0]);
});
