import assert from 'node:assert/strict';
import test from 'node:test';
import { ramSearchNextPage } from '../../src/rom/ram-search-next-page.mjs';

test('$7D71 advances H, clears L, and preserves carry', () => {
  assert.deepEqual(ramSearchNextPage(0xff, 1), { hl: 0, f: 0x51 });
  assert.deepEqual(ramSearchNextPage(0x7f, 0), { hl: 0x8000, f: 0x94 });
  assert.deepEqual(ramSearchNextPage(0, 0), { hl: 0x0100, f: 0 });
});

test('$7D71 validates byte inputs', () => {
  assert.throws(() => ramSearchNextPage(-1, 0), RangeError);
  assert.throws(() => ramSearchNextPage(0, 256), RangeError);
});
