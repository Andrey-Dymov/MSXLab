import assert from 'node:assert/strict';
import test from 'node:test';
import { incrementHl, decrementHl, decrementA } from '../../src/rom/register-steps.mjs';

test('HL operations wrap at 16 bits and preserve all flags', () => {
  assert.deepEqual(incrementHl(0xffff, 0xa5), { hl: 0, f: 0xa5 });
  assert.deepEqual(decrementHl(0, 0xff), { hl: 0xffff, f: 0xff });
  assert.deepEqual(incrementHl(0x12ff, 0), { hl: 0x1300, f: 0 });
});

test('DEC A updates arithmetic flags and preserves carry', () => {
  assert.deepEqual(decrementA(0, 1), { a: 0xff, f: 0xbb });
  assert.deepEqual(decrementA(0x80, 0), { a: 0x7f, f: 0x3e });
  assert.deepEqual(decrementA(1, 1), { a: 0, f: 0x43 });
});
