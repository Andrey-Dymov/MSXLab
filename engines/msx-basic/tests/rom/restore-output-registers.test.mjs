import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { restoreOutputRegisters } from '../../src/rom/restore-output-registers.mjs';

test('$7300 restores BC, DE, HL and return address in stack order', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56, 0xbc, 0x9a, 0x23, 0xc1].forEach((value, i) => memory.write(0xe100 + i, value));
  assert.deepEqual(restoreOutputRegisters(memory, 0xe100, 0xa5), { bc: 0x1234, de: 0x5678, hl: 0x9abc, pc: 0xc123, sp: 0xe108, f: 0xa5 });
});

test('$7300 wraps the stack address', () => {
  const memory = new Memory();
  [0x34, 0x12, 0x78, 0x56, 0xbc, 0x9a, 0x23, 0xc1].forEach((value, i) => memory.write((0xfffc + i) & 0xffff, value));
  assert.deepEqual(restoreOutputRegisters(memory, 0xfffc, 1), { bc: 0x1234, de: 0x5678, hl: 0x9abc, pc: 0xc123, sp: 4, f: 1 });
});
