import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { updateDataPointer } from '../../src/rom/data-pointer.mjs';

test('$63DE saves DATPTR little-endian and exchanges registers', () => {
  const memory = new Memory();
  assert.deepEqual(updateDataPointer(memory, 0x1234, 0xabcd, 0x55), { hl: 0xabcd, de: 0x1234, f: 0x55 });
  assert.equal(memory.read(0xf6c8), 0x34);
  assert.equal(memory.read(0xf6c9), 0x12);
});
