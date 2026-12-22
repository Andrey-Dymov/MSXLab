import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { popHlAndReturn } from '../../src/rom/pop-hl-return.mjs';

test('POP HL followed by RET reads two little-endian words', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56].forEach((value, index) => memory.write(0xe100 + index, value));
  assert.deepEqual(popHlAndReturn(memory, 0xe100, 0xa5), { hl: 0x1234, pc: 0x5678, sp: 0xe104, f: 0xa5 });
});

test('the stack pointer wraps between bytes', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56].forEach((value, index) => memory.write((0xfffe + index) & 0xffff, value));
  assert.deepEqual(popHlAndReturn(memory, 0xfffe, 1), { hl: 0x1234, pc: 0x5678, sp: 2, f: 1 });
});
