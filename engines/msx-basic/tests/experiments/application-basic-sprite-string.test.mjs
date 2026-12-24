import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

function run(source) {
  const machine=createMachine({dialect:'msx'}); machine.initialize(); machine.clearOutput();
  machine.loadText(source); machine.run(); return machine;
}

test('SPRITE$ writes and reads 8-byte patterns, padding and using VRAM', () => {
  const m=run('10 SCREEN 2,0:SPRITE$(2)="AB":PRINT LEN(SPRITE$(2));ASC(SPRITE$(2))\n20 END');
  assert.deepEqual([...m.state.msxVideo.readSpritePattern(2,0)],[65,66,0,0,0,0,0,0]);
  assert.equal(m.state.msxVideo.read(0x3810),65);
  assert.match(m.getOutput(),/8\s+65/);
});
test('SCREEN 1 selects sprite pattern table $3800 like MSX1 PAL BIOS', () => {
  const m=run('10 SCREEN 1,0:SPRITE$(1)="AB":PRINT ASC(SPRITE$(1)):END');
  assert.equal(m.state.msxVideo.register(6),7);
  assert.equal(m.state.msxVideo.read(0x3808),65);
  assert.equal(m.state.msxVideo.read(0x3809),66);
  assert.match(m.getOutput(),/65/);
});
test('SPRITE$ 16x16 writes 32 bytes, honours VDP R6, and supports LET', () => {
  const m=run('10 SCREEN 2,2:VDP(6)=2:LET SPRITE$(1)=STRING$(32,65)\n20 PRINT LEN(SPRITE$(1)):END');
  assert.deepEqual([...m.state.msxVideo.readSpritePattern(1,2)],Array(32).fill(65));
  assert.equal(m.state.msxVideo.read(0x1020),65);
  assert.match(m.getOutput(),/32/);
});
test('SPRITE$ rejects out-of-range indices and retains SPRITE ON/OFF', () => {
  for(const [size,index] of [[0,256],[2,64],[0,-1]]) {
    const m=run(`10 SCREEN 2,${size}:SPRITE$(${index})="A":END`);
    assert.match(m.getOutput(),/ERROR/);
  }
  const m=run('10 ON SPRITE GOSUB 100:SPRITE ON:SPRITE OFF:END\n100 RETURN');
  assert.doesNotMatch(m.getOutput(),/ERROR/);
});
test('SPRITE$ token survives SAVE and a Russian 0xff byte in a literal', () => {
  const source='10 SCREEN 2:SPRITE$(0)="Ъ":PRINT ASC(SPRITE$(0)):END';
  const m=run(source), saved=m.saveText();
  assert.match(saved,/SPRITE\$\(0\)/); assert.match(saved,/Ъ/);
  assert.equal(m.state.msxVideo.readSpritePattern(0,0)[0],255);
  assert.match(m.getOutput(),/255/);
  const copy=run(saved);assert.equal(copy.state.msxVideo.readSpritePattern(0,0)[0],255);
});
