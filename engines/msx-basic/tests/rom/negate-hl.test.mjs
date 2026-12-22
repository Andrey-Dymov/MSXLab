import assert from 'node:assert/strict';
import test from 'node:test';
import { negateHl } from '../../src/rom/negate-hl.mjs';

test('$587B negates HL with 16-bit wrapping', () => {
  assert.deepEqual(negateHl(0), { hl: 0, a: 0, f: 0x41 });
  assert.equal(negateHl(1).hl, 0xffff);
  assert.equal(negateHl(0x8000).hl, 0x8000);
  assert.equal(negateHl(0xffff).hl, 1);
});

test('$587B validates the input register pair', () => {
  assert.throws(() => negateHl(-1), RangeError);
});
