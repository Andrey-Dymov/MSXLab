import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
test('startup delay yields after one iteration and can be resumed',()=>{
  const memory=new Memory();const input={pc:0x7d0d,hl:2,bc:0x0100,de:0,sp:0xf000,a:0,f:0};
  const paused=continueBasicExpression(memory,input);assert.equal(paused.pc,0x7d0d);assert.equal(paused.hl,1);
  const result=continueBasicExpression(memory,paused,{stopAt:[0x7d14]});assert.equal(result.pc,0x7d14);assert.equal(result.hl,0);
});
test('RAM probe yields after one byte and can resume through next-page return',()=>{
  const memory=new Memory();memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
  memory.write(0xef00,0x51);
  const input={pc:0x7d5d,hl:0,bc:0,de:0,sp:0xf000,a:0,f:0};
  const paused=continueBasicExpression(memory,input);assert.equal(paused.pc,0x7d60);assert.equal(paused.hl,0xef01);assert.equal(memory.read(0xef00),0x51);
  const result=continueBasicExpression(memory,{...paused,pc:0x7d71,hl:0x80ff},{stopAt:[0xc123]});
  assert.equal(result.pc,0xc123);assert.equal(result.hl,0x8100);
});
