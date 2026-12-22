import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getValueType, valueTypeTail } from '../../src/rom/value-type.mjs';

test('GETYPR uses VALTYP and returns Z and C for string type', () => {
  assert.deepEqual(getValueType({read: address => { assert.equal(address, 0xf663); return 3; }}), {a: 0, f: 0x45});
  assert.deepEqual(getValueType({read: () => 8}), valueTypeTail(8));
});
test('GETYPR matches WebMSX SCF bits 3/5 when VALTYP is below 3', () => {
  assert.deepEqual(getValueType({read: () => 2}), {a: 0xff, f: 0x85});
  assert.deepEqual(getValueType({read: () => 0}), {a: 0xfd, f: 0x81});
});
test('shared $55A3 tail wraps to byte and resets carry', () => {
  assert.deepEqual(valueTypeTail(3), {a: 0, f: 0x44});
  assert.deepEqual(valueTypeTail(4), {a: 1, f: 0});
  assert.throws(() => valueTypeTail(256), RangeError);
});
