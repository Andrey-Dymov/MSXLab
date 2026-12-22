import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { clearDrawFlags, orDrawFlags, writeDataFlags } from '../../src/rom/flag-tails.mjs';

test('$5300 stores A into DORES and clears A', () => {
  const memory = new Memory();
  assert.deepEqual(writeDataFlags(memory, 0xa5), { a: 0, f: 0x44 });
  assert.equal(memory.read(0xf664), 0xa5);
});

test('$5E3D clears DRWFLG and A', () => {
  const memory = new Memory();
  memory.write(0xfcbb, 0xff);
  assert.deepEqual(clearDrawFlags(memory), { a: 0, f: 0x44 });
  assert.equal(memory.read(0xfcbb), 0);
});

test('$5E48 ORs A with DRWFLG', () => {
  const memory = new Memory();
  memory.write(0xfcbb, 0x20);
  assert.deepEqual(orDrawFlags(memory, 0x81), { a: 0xa1, f: 0xa0, hl: 0xfcbb });
  assert.equal(memory.read(0xfcbb), 0xa1);
});
