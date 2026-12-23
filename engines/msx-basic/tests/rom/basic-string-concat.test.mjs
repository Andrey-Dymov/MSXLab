import { test } from 'node:test';
import assert from 'node:assert/strict';
import { concatStringLength } from '../../src/rom/basic-string-concat.mjs';

test('BASIC string concatenation length distinguishes 255 from overflow', () => {
  assert.deepEqual(concatStringLength(0, 0), { length: 0, overflow: false });
  assert.deepEqual(concatStringLength(127, 128), { length: 255, overflow: false });
  assert.deepEqual(concatStringLength(255, 1), { length: 0, overflow: true });
  assert.throws(() => concatStringLength(256, 0), RangeError);
});
