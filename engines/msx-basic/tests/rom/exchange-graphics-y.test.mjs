import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { exchangeGraphicsY } from '../../src/rom/exchange-graphics-y.mjs';

test('$588E exchanges DE with graphics Y and restores HL', () => {
  const memory = new Memory();
  memory.write(0xfcb5, 0xcd); memory.write(0xfcb6, 0xab);
  memory.write(0xf000, 0x23); memory.write(0xf001, 0xc1);
  assert.deepEqual(exchangeGraphicsY(memory, { a: 12, f: 0x55, de: 0x1234, hl: 0x7654, sp: 0xf000 }),
    { a: 12, f: 0x55, de: 0xabcd, hl: 0x7654, sp: 0xf002, pc: 0xc123 });
  assert.equal(memory.read(0xfcb5), 0x34); assert.equal(memory.read(0xfcb6), 0x12);
  assert.equal(memory.read(0xeffe), 0x54); assert.equal(memory.read(0xefff), 0x76);
});

test('$588E respects overlap between stack and GYPOS', () => {
  const memory = new Memory();
  const result = exchangeGraphicsY(memory, { a: 0, f: 0, de: 0x1234, hl: 0xabcd, sp: 0xfcb7 });
  assert.equal(result.de, 0xabcd);
  assert.equal(result.hl, 0x1234);
});
