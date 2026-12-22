import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { storeToken } from '../../src/rom/store-token.mjs';

test('BASIC $5583 writes byte, low and high byte behind HL and restores the stack', () => {
  const memory = new Memory();
  memory.write(0xf000, 0x23); memory.write(0xf001, 0xc1);
  const result = storeToken(memory, { a: 0x0e, b: 0x12, c: 0x34, f: 0x55, hl: 0xe100, sp: 0xf000 });
  assert.deepEqual(result, {a: 14, b: 18, c: 52, f: 85, hl: 0xe100, sp: 0xf002, pc: 0xc123});
  assert.deepEqual([memory.read(0xe0fd), memory.read(0xe0fe), memory.read(0xe0ff)], [14, 52, 18]);
  assert.deepEqual([memory.read(0xeffe), memory.read(0xefff)], [0, 0xe1]);
});
test('stack overlap follows actual memory ordering', () => {
  const memory = new Memory();
  const result = storeToken(memory, { a: 1, b: 2, c: 3, f: 0, hl: 0x1000, sp: 0x1001 });
  assert.equal(result.hl, 0x1002);
});
