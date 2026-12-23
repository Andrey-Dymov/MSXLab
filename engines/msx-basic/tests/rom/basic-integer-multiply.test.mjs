import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

test('integer multiply preserves sign and stores the result in DAC', () => {
  for (const [left, right, expected] of [[2,3,6],[0xfffe,3,0xfffa],[2,0xfffd,0xfffa],[0xfffe,0xfffd,6],[0,0x8000,0]]) {
    const memory=new Memory(); memory.write(0xf000,0x76); memory.write(0xf001,0x4c);
    const state=continueBasicExpression(memory,{pc:0x3193,sp:0xf000,hl:left,de:right,bc:0x1234,a:0x55,f:0},{stopAt:[0x4c76,0x2fcb]});
    assert.equal(state.pc,0x4c76);assert.equal(memory.read(0xf663),2);
    assert.equal(memory.read(0xf7f8)|(memory.read(0xf7f9)<<8),expected);
  }
});
