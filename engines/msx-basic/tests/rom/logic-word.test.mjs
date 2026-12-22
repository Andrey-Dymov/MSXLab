import assert from 'node:assert/strict';
import test from 'node:test';
import { orWord, andWord, xorWord } from '../../src/rom/logic-word.mjs';

test('bitwise BASIC word operations return high and low bytes and flags', () => {
  assert.deepEqual(orWord(0x80, 0x12, 0x01, 0x34), { a: 0x81, l: 0x36, f: 0x84 });
  assert.deepEqual(andWord(0x80, 0x12, 0x01, 0x34), { a: 0, l: 0x10, f: 0x54 });
  assert.deepEqual(xorWord(0xff, 0x12, 0xff, 0x34), { a: 0, l: 0x26, f: 0x44 });
});

test('word operators require byte-sized operands', () => {
  for (const operation of [orWord, andWord, xorWord]) {
    assert.throws(() => operation(0, 0, 256, 0), RangeError);
  }
});
