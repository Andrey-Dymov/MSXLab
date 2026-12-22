import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { readDacToRegisters, writeDacFromRegisters } from '../../src/rom/dac-single-registers.mjs';

test('$2EC1 writes DE:BC in little endian and preserves HL and F', () => {
  const memory = new Memory();
  assert.deepEqual(writeDacFromRegisters(memory, { bc: 0x1234, de: 0xabcd, hl: 0xe000, f: 0x55 }),
    { bc: 0x1234, de: 0x1234, hl: 0xe000, f: 0x55 });
  assert.deepEqual([...memory.buffer(0xf7f6, 4)], [0x34, 0x12, 0xcd, 0xab]);
});

test('$2ECC restores DE:BC and leaves HL = BC', () => {
  const memory = new Memory();
  memory.buffer(0xf7f6, 4).set([0x34, 0x12, 0xcd, 0xab]);
  assert.deepEqual(readDacToRegisters(memory, { f: 0xaa }),
    { bc: 0x1234, de: 0xabcd, hl: 0x1234, f: 0xaa });
});
