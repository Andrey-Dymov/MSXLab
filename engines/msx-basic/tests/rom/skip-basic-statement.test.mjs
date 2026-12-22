import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { skipBasicStatement } from '../../src/rom/skip-basic-statement.mjs';

function run(bytes, entry = 0x485b, bc = 0x1234, de = 0x5000) {
  const memory = new Memory();
  memory.write(0xff48, 0xc9); memory.write(0xf000, 0x23); memory.write(0xf001, 0xc1);
  bytes.forEach((v, i) => memory.write(0xe100 + i, v));
  const result = skipBasicStatement(memory, { a: 0, f: 0, bc, de, hl: 0xe100, sp: 0xf000 }, { entry });
  return result;
}
test('statement stops at colon outside quotes', () => {
  const r = run([65, 34, 58, 34, 66, 58, 67, 0]);
  assert.equal(r.hl, 0xe105); assert.equal(r.a, 58); assert.equal(r.pc, 0xc123);
});
test('line scanner ignores colon and function token header', () => {
  const r = run([65, 58, 0xff, 0x8b, 66, 0], 0x485d);
  assert.equal(r.hl, 0xe105); assert.equal(r.a, 0); assert.equal(r.de, 0x5000);
});
test('IF increments nesting only when an outside delimiter is active', () => {
  assert.equal(run([0x8b, 0], 0x485b, 0, 0xff01).de, 1);
  assert.equal(run([0x8b, 0], 0x485d, 0, 0x1001).de, 0x1001);
});
test('custom delimiters swap while inside quotes', () => {
  const r = run([34, 58, 59, 0], 0x4861, 0x3b3a);
  assert.equal(r.hl, 0xe102); assert.equal(r.a, 59);
});
