import assert from 'node:assert/strict';
import test from 'node:test';
import { equivalenceByte } from '../../src/rom/equivalence-byte.mjs';

test('entry $4FB3 returns complement of the XOR with CPL flags', () => {
  assert.deepEqual(equivalenceByte(0, 0), { a: 0xff, f: 0x7e });
  assert.deepEqual(equivalenceByte(0xff, 0), { a: 0, f: 0x96 });
  assert.deepEqual(equivalenceByte(0x55, 0xaa), { a: 0, f: 0x96 });
  assert.deepEqual(equivalenceByte(0x80, 0), { a: 0x7f, f: 0xba });
});

test('entry $4FB3 requires byte values', () => {
  assert.throws(() => equivalenceByte(-1, 0), RangeError);
  assert.throws(() => equivalenceByte(0, 256), RangeError);
});
