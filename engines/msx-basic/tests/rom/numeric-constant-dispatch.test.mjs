import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { dispatchNumericConstant } from '../../src/rom/numeric-constant-dispatch.mjs';
const base = {a: 0, f: 0, hl: 0, de: 0};
test('line pointer resolves line number, including wrapping', () => {
  const m = new Memory(); m.write(0xf668, 13); m.write(0xf66a, 0xfd); m.write(0xf66b, 0xff); m.write(0, 0x34); m.write(1, 0x12);
  const s = dispatchNumericConstant(m, base);
  assert.equal(s.pc, 0x3236); assert.equal(s.hl, 0x1234); assert.equal(s.de, 1);
});
test('integer literal populates type and integer DAC', () => {
  const m = new Memory(); m.write(0xf668, 0x11); m.write(0xf669, 2); m.write(0xf66a, 0x78); m.write(0xf66b, 0x56);
  const s = dispatchNumericConstant(m, base);
  assert.equal(s.pc, 0x2f08); assert.equal(s.hl, 0xf66a);
  assert.deepEqual([m.read(0xf663), m.read(0xf7f8), m.read(0xf7f9)], [2,0x78,0x56]);
});
