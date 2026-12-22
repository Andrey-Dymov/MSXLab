import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { makeTemporaryStringDescriptor } from '../../src/rom/temporary-string-descriptor.mjs';

test('$662A stores length and string address in DSCTMP', () => {
  const memory = new Memory();
  memory.write(0xe100, 0x23);
  memory.write(0xe101, 0xc1);
  assert.deepEqual(makeTemporaryStringDescriptor(memory, { a: 3, de: 0x4567, sp: 0xe100, f: 0xa5 }),
    { a: 3, de: 0x4567, hl: 0xf698, sp: 0xe102, pc: 0xc123, f: 0xa5 });
  assert.deepEqual([...memory.buffer(0xf698, 3)], [3, 0x67, 0x45]);
  assert.deepEqual([...memory.buffer(0xe0fe, 2)], [0x98, 0xf6]);
});

test('$662A preserves the effect of descriptor overlap with PUSH HL', () => {
  const memory = new Memory();
  assert.equal(makeTemporaryStringDescriptor(memory, { a: 3, de: 0x4567, sp: 0xf69a, f: 0 }).hl, 0x6703);
});
