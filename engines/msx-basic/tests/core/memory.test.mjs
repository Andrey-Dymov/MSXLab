import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';

test('reads and writes the full 16-bit address range', () => {
  const memory = new Memory();
  assert.equal(memory.read(0), 0);
  assert.equal(memory.read(0xffff), 0);
  memory.write(0, 0x34);
  memory.write(0xffff, 0x12);
  assert.equal(memory.read(0), 0x34);
  assert.equal(memory.read(0xffff), 0x12);
});

test('named bytes and buffers share the same addressable storage', () => {
  const memory = new Memory();
  memory.defineByte('cursor', 0x1234);
  const view = memory.buffer(0x1234, 2);
  memory.namedBytes.cursor = 3;
  assert.equal(memory.read(0x1234), 3);
  assert.equal(view[0], 3);
  view[0] = 8;
  memory.write(0x1235, 9);
  assert.equal(memory.namedBytes.cursor, 8);
  assert.deepEqual([...view], [8, 9]);
});

test('invalid addresses, values, names and out-of-range buffers fail', () => {
  const memory = new Memory();
  for (const address of [-1, 65536, 1.5, NaN]) {
    assert.throws(() => memory.read(address), RangeError);
    assert.throws(() => memory.write(address, 0), RangeError);
  }
  for (const value of [-1, 256, 1.5, NaN]) {
    assert.throws(() => memory.write(0, value), RangeError);
  }
  assert.throws(() => memory.buffer(0xffff, 2), RangeError);
  assert.throws(() => memory.buffer(0, -1), RangeError);
  memory.defineByte('flag', 0xffff);
  assert.throws(() => memory.defineByte('flag', 0), TypeError);
  assert.throws(() => { memory.namedBytes.flag = 256; }, RangeError);
});
