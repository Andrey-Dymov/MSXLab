import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('WIDTH respects the machine-owned H_WIDT hook', () => {
  const memory = new Memory();
  const start = {pc:0x51cc,a:10,f:0,bc:0,de:10,hl:0xe100,sp:0xf000};
  assert.equal(continueBasicExpression(memory,start).pc, 0xff84);
  memory.write(0xff84,0xc9);
  const result=continueBasicExpression(memory,start,{stopAt:[0x51cf]});
  assert.equal(result.pc,0x51cf);
  assert.equal(result.sp,start.sp);
});
