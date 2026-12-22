import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { readChannelByte } from '../../src/rom/channel-byte.mjs';

test('$6D79 returns the byte addressed by HL and preserves flags', () => {
  const memory = new Memory();
  memory.write(0xe100, 0xab);
  assert.deepEqual(readChannelByte(memory, 0xe100, 0x55), { a: 0xab, f: 0x55, hl: 0xe100 });
  assert.equal(memory.read(0xe100), 0xab);
});

test('$6D79 rejects invalid register values', () => {
  const memory = new Memory();
  assert.throws(() => readChannelByte(memory, 0x10000, 0), RangeError);
  assert.throws(() => readChannelByte(memory, 0, -1), RangeError);
});
