import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { popDeClearAndReturn } from '../../src/rom/pop-de-clear-return.mjs';

test('$695A restores DE, clears A, and returns', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56].forEach((value, i) => memory.write(0xe100 + i, value));
  assert.deepEqual(popDeClearAndReturn(memory, 0xe100), { de: 0x1234, pc: 0x5678, sp: 0xe104, a: 0, f: 0x44 });
});

test('$695A wraps SP and validates its range', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56].forEach((value, i) => memory.write((0xfffe + i) & 0xffff, value));
  assert.deepEqual(popDeClearAndReturn(memory, 0xfffe), { de: 0x1234, pc: 0x5678, sp: 2, a: 0, f: 0x44 });
  assert.throws(() => popDeClearAndReturn(memory, 0x10000), RangeError);
});
