import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { fillChannel } from '../../src/rom/channel-fill.mjs';

test('$6CF6 fills B bytes, wraps HL, and preserves flags', () => {
  const memory = new Memory();
  assert.deepEqual(fillChannel(memory, { a: 0x42, b: 2, hl: 0xffff, f: 0xa5 }),
    { a: 0x42, b: 0, hl: 1, f: 0xa5 });
  assert.equal(memory.read(0xffff), 0x42);
  assert.equal(memory.read(0), 0x42);
});

test('$6CF5 clears A/F and B=0 executes 256 writes', () => {
  const memory = new Memory();
  memory.write(0xe100, 1);
  memory.write(0xe1ff, 1);
  assert.deepEqual(fillChannel(memory, { a: 8, b: 0, hl: 0xe100, f: 1 }, true),
    { a: 0, b: 0, hl: 0xe200, f: 0x44 });
  assert.equal(memory.read(0xe100), 0);
  assert.equal(memory.read(0xe1ff), 0);
});
