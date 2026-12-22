import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { returnOptionWithCarry, returnDefaultOption } from '../../src/rom/parse-option-returns.mjs';

test('$7830 returns the stacked pointer and sets carry', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56].forEach((value, i) => memory.write(0xe100 + i, value));
  assert.deepEqual(returnOptionWithCarry(memory, 0xe100, 0xff), { hl: 0x1234, pc: 0x5678, sp: 0xe104, f: 0xc5 });
});

test('$7833 consumes the stacked word and returns the default option', () => {
  const reads = [];
  const memory = { read(address) { reads.push(address); return address & 255; } };
  assert.deepEqual(returnDefaultOption(memory, 0xfffe, 0xa5), { bc: 0x0c05, pc: 0x0100, sp: 2, f: 0xa5 });
  assert.deepEqual(reads, [0xfffe, 0xffff, 0, 1]);
});
