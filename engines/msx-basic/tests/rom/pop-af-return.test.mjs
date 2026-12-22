import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { popAfAndReturn } from '../../src/rom/pop-af-return.mjs';

test('$66A7 restores all flag bits and A from the stack', () => {
  const memory = new Memory();
  [0x28, 0xab, 0x78, 0x56].forEach((value, i) => memory.write(0xe100 + i, value));
  assert.deepEqual(popAfAndReturn(memory, 0xe100), { f: 0x28, a: 0xab, pc: 0x5678, sp: 0xe104 });
});

test('$66A7 wraps SP between bytes', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56].forEach((value, i) => memory.write((0xfffe + i) & 0xffff, value));
  assert.deepEqual(popAfAndReturn(memory, 0xfffe), { f: 0x34, a: 0x12, pc: 0x5678, sp: 2 });
});
