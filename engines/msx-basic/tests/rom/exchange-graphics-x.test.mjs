import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { exchangeGraphicsX } from '../../src/rom/exchange-graphics-x.mjs';

test('$589B exchanges BC and GXPOS and restores HL', () => {
  const memory = new Memory();
  memory.write(0xfcb3, 0x78);
  memory.write(0xfcb4, 0x56);
  memory.write(0xf000, 0x23);
  memory.write(0xf001, 0xc1);
  const result = exchangeGraphicsX(memory, { bc: 0x1234, hl: 0xabcd, sp: 0xf000, a: 0xa5, f: 0x55 });
  assert.deepEqual(result, { a: 0xa5, f: 0x55, bc: 0x5678, hl: 0xabcd, sp: 0xf002, pc: 0xc123 });
  assert.deepEqual([memory.read(0xfcb3), memory.read(0xfcb4)], [0x34, 0x12]);
});

test('$589B models stack and GXPOS overlap', () => {
  const memory = new Memory();
  const result = exchangeGraphicsX(memory, { bc: 0x1234, hl: 0xabcd, sp: 0xfcb7, a: 0, f: 0 });
  assert.equal(result.bc, 0x1234);
  assert.equal(result.hl, 0xabcd);
  assert.deepEqual([memory.read(0xfcb3), memory.read(0xfcb4)], [0x34, 0x12]);
});
