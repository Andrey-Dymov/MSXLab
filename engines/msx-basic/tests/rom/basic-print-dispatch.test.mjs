import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('PRINT stops before executing unknown character hook', () => {
  const memory = new Memory();
  memory.write(0xff48, 0xc3);
  const state = {pc:0x4a24,a:0x41,f:0,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000};
  assert.deepEqual(continueBasicExpression(memory,state),state);
});
test('PRINT channel redirect does not require the character hook', () => {
  const memory = new Memory();
  memory.write(0xff48, 0xc3);
  const state = {pc:0x4a24,a:0x23,f:0,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000};
  const result=continueBasicExpression(memory,state,{stopAt:[0x6d5a]});
  assert.equal(result.pc,0x6d5a);
  assert.equal(result.sp,0xeffe);
});
