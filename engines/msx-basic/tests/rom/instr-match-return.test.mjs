import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { instrMatchReturn } from '../../src/rom/instr-match-return.mjs';

test('$695D restores search registers and computes the match position', () => {
  const memory = new Memory();
  [0x01, 0x20, 0x34, 0x12, 0x78, 0x56, 0x05, 0x30, 0x23, 0xc1].forEach((value, i) => memory.write(0xe100 + i, value));
  assert.deepEqual(instrMatchReturn(memory, 0xe100), { a: 0x16, f: 0, hl: 0x2001, de: 0x5678, bc: 0x3005, pc: 0xc123, sp: 0xe10a });
});

test('$695D preserves carry from ADD while INC wraps', () => {
  const memory = new Memory();
  [0, 0, 0, 0, 0, 0, 0xff, 0, 0, 0].forEach((value, i) => memory.write(0xe100 + i, value));
  const result = instrMatchReturn(memory, 0xe100);
  assert.equal(result.a, 0);
  assert.equal(result.f, 0x50);
});
