import test from 'node:test';
import assert from 'node:assert/strict';
import {msxCvd} from '../../src/experiments/application-basic/port6502/msx-cvd.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('CVD decodes selected packed decimal values', () => {
  assert.equal(msxCvd(Uint8Array.of(0,0,0,0,0,0,0,0)),0);
  assert.equal(msxCvd(Uint8Array.of(193,21,0,0,0,0,0,0)),-1.5);
  assert.equal(msxCvd(Uint8Array.of(64,18,80,0,0,0,0,0)),0.125);
  assert.throws(()=>msxCvd(Uint8Array.of(65,0xff,0,0,0,0,0,0)),/BCD/);
});

test('CVD evaluates an eight-byte string as a BASIC number', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 A=CVD(CHR$(193)+CHR$(21)+STRING$(6,0))\n20 POKE &HC100,-(A=-1.5):POKE &HC1F0,1:END');
  m.run({maxStatements:100});
  assert.deepEqual([m.state.MEM[0xc1f0],m.state.MEM[0xc100]],[1,1]);
});
