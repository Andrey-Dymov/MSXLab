import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { extractStringArgument } from '../../src/rom/string-argument-stack.mjs';

test('$68E6 restores return address and places the argument into B', () => {
  const memory = new Memory();
  [0x23, 0xc1, 0x78, 0x56].forEach((value, i) => memory.write(0xe100 + i, value));
  assert.deepEqual(extractStringArgument(memory, 0xe100, 0xa5), { bc: 0x7823, de: 0x5678, pc: 0xc123, sp: 0xe104, f: 0xa5 });
  assert.deepEqual([...memory.buffer(0xe100, 4)], [0x23, 0xc1, 0x23, 0xc1]);
});

test('$68E6 wraps the stack address', () => {
  const memory = new Memory();
  [0x23, 0xc1, 0x78, 0x56].forEach((value, i) => memory.write((0xfffe + i) & 0xffff, value));
  assert.deepEqual(extractStringArgument(memory, 0xfffe, 1), { bc: 0x7823, de: 0x5678, pc: 0xc123, sp: 2, f: 1 });
});
