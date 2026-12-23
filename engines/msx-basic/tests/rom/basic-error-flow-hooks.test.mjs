import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('BASIC error dispatcher yields to an unimplemented H_ERRO hook', () => {
  const memory = new Memory();
  const state = {pc:0x406f,sp:0xf000,hl:0xe100,bc:0x1234,de:5,a:0,f:0};
  assert.deepEqual(continueBasicExpression(memory,state),state);
});
test('BASIC error dispatcher can advance with default H_ERRO', () => {
  const memory = new Memory();memory.write(0xffb1,0xc9);
  const state = {pc:0x406f,sp:0xf000,hl:0xe100,bc:0x1234,de:5,a:0,f:0};
  const result = continueBasicExpression(memory,state,{stopAt:[0x62f0]});
  assert.equal(result.pc,0x62f0);
  assert.equal(result.de,5);
});
