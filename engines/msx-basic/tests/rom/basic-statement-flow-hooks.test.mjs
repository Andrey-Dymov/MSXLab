import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('IF statement dispatcher yields at a nonstandard H_GONE hook', () => {
  const memory = new Memory();
  const state = {pc:0x4646,a:0x41,f:0,bc:0x1234,de:0x2345,hl:0xe100,sp:0xf000};
  const result = continueBasicExpression(memory,state);
  assert.equal(result.pc,0xff43);
  assert.equal(result.sp,0xeffe);
  assert.equal(memory.read(0xeffe)|(memory.read(0xefff)<<8),0x4649);
});
test('statement fetch yields before unknown H_CHRG', () => {
  const memory = new Memory();
  const state = {pc:0x4640,a:0,f:0,bc:0,de:0,hl:0xe100,sp:0xf000};
  assert.deepEqual(continueBasicExpression(memory,state),state);
});
