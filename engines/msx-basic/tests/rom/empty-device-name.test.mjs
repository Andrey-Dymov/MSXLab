import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeEmptyDeviceName } from '../../src/rom/empty-device-name.mjs';

test('$7FB7 increments B only when the device-name length is zero', () => {
  assert.deepEqual(normalizeEmptyDeviceName(0, 0x12), { a: 0, b: 0x13, de: 0xfd89, f: 0 });
  assert.deepEqual(normalizeEmptyDeviceName(1, 0x12), { a: 1, b: 0x12, de: 0xfd89, f: 0x10 });
  assert.deepEqual(normalizeEmptyDeviceName(0, 0xff), { a: 0, b: 0, de: 0xfd89, f: 0x50 });
});

test('$7FB7 requires byte registers', () => {
  assert.throws(() => normalizeEmptyDeviceName(256, 1), RangeError);
});
