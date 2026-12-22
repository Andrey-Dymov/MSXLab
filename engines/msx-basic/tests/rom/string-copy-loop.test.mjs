import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { copyStringLoop } from '../../src/rom/string-copy-loop.mjs';

test('$69DB stops when C reaches zero, before decrementing B', () => {
  const memory = new Memory();
  [0x12, 0x34, 0x56].forEach((value, i) => memory.write(0xe100 + i, value));
  const result = copyStringLoop(memory, { b: 5, c: 2, de: 0xe100, hl: 0xe200, f: 1 });
  assert.deepEqual(result, { a: 0x34, b: 4, c: 0, de: 0xe102, hl: 0xe202, f: 0x43 });
  assert.deepEqual([...memory.buffer(0xe200, 3)], [0x12, 0x34, 0]);
});

test('$69DB stops on B exhaustion and handles overlapping buffers', () => {
  const memory = new Memory();
  memory.write(0xe100, 0x42);
  const result = copyStringLoop(memory, { b: 3, c: 9, de: 0xe100, hl: 0xe101, f: 0 });
  assert.deepEqual(result, { a: 0x42, b: 0, c: 6, de: 0xe103, hl: 0xe104, f: 2 });
  assert.deepEqual([...memory.buffer(0xe100, 4)], [0x42, 0x42, 0x42, 0x42]);
});
