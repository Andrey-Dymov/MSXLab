import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { restoreTemp2 } from '../../src/rom/restore-temp2.mjs';

test('$60AD reads the little-endian TEMP2 word and preserves F', () => {
  const memory = new Memory();
  memory.write(0xf6bc, 0x34);
  memory.write(0xf6bd, 0xa2);
  assert.deepEqual(restoreTemp2(memory, 0x55), { hl: 0xa234, f: 0x55 });
});

test('$60AD rejects an invalid flag byte', () => {
  assert.throws(() => restoreTemp2(new Memory(), 256), RangeError);
});
