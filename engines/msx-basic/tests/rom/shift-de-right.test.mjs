import assert from 'node:assert/strict';
import test from 'node:test';
import { shiftDeRight } from '../../src/rom/shift-de-right.mjs';

test('$59B4 shifts both bytes and preserves sign/zero/parity from initial D', () => {
  assert.deepEqual(shiftDeRight(0x0001), { de: 0, a: 0, f: 0x45 });
  assert.deepEqual(shiftDeRight(0x8000), { de: 0x4000, a: 0, f: 0x80 });
  assert.deepEqual(shiftDeRight(0xffff), { de: 0x7fff, a: 0xff, f: 0xad });
});

test('$59B4 rejects invalid register pairs', () => {
  assert.throws(() => shiftDeRight(0x10000), RangeError);
});
