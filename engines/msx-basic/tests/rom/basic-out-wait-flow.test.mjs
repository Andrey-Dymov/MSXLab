import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('port access without device yields to caller', () => {
  const memory = new Memory();
  for (const pc of [0x4019, 0x4032]) {
    const state = {pc, a: 3, f: 0, bc: 0x1234, de: 0x0102, hl: 0, sp: 0xf000};
    assert.deepEqual(continueBasicExpression(memory, state), state);
  }
});
test('WAIT yields after an unsatisfied port read', () => {
  const memory = new Memory();
  let reads = 0;
  const state = {pc: 0x4032, a: 3, f: 0, bc: 0x1234, de: 0x0100, hl: 0, sp: 0xf000};
  const result = continueBasicExpression(memory, state, {portIO: {input: () => { reads++; return 0; }}});
  assert.equal(reads, 1);
  assert.equal(result.pc, 0x402f);
});
test('INP yields at port read without an adapter', () => {
  const memory = new Memory();
  const state = {pc: 0x4004, a: 3, f: 0, bc: 0x1234, de: 0x0102, hl: 0x4321, sp: 0xf000};
  const result = continueBasicExpression(memory, state);
  assert.equal(result.pc, 0x4006);
  assert.equal(result.bc, 0x4321);
});
