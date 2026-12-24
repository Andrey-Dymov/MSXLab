import test from 'node:test';
import assert from 'node:assert/strict';
import {msxCvs} from '../../src/experiments/application-basic/port6502/msx-cvs.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('CVS decodes selected packed decimal values', () => {
  assert.equal(msxCvs(Uint8Array.of(0,0,0,0)),0);
  assert.equal(msxCvs(Uint8Array.of(193,21,0,0)),-1.5);
  assert.equal(msxCvs(Uint8Array.of(70,18,52,86)),123456);
  assert.equal(msxCvs(Uint8Array.of(64,18,80,0)),0.125);
  assert.throws(()=>msxCvs(Uint8Array.of(65,0xff,0,0)),/BCD/);
});

test('CVS evaluates a four-byte string as a BASIC number', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 A=CVS(CHR$(193)+CHR$(21)+CHR$(0)+CHR$(0))\n20 POKE &HC100,-(A=-1.5):POKE &HC1F0,1:END');
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100]],[1,1]);
});
