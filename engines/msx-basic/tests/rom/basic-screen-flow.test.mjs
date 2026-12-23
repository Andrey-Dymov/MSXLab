import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
const initial={pc:0x79cc,sp:0xf000,hl:0xe200,de:0,bc:0,a:0x31,f:0};
test('SCREEN preserves an unknown machine hook as a boundary',()=>{
  const memory=new Memory();memory.write(0xffc0,0xc3);
  assert.equal(continueBasicExpression(memory,initial).pc,0xffc0);
});
test('SCREEN executes the default or a supplied hook before its parser',()=>{
  const memory=new Memory();memory.write(0xffc0,0xc9);
  assert.equal(continueBasicExpression(memory,initial,{stopAt:[0x79cf]}).pc,0x79cf);
  memory.write(0xffc0,0xc3);let calls=0;
  assert.equal(continueBasicExpression(memory,initial,{onScreenHook:()=>calls++,stopAt:[0x79cf]}).pc,0x79cf);
  assert.equal(calls,1);
});
test('SCREEN width entry $5201 uses A independently of E',()=>{
  const memory=new Memory();memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
  const state=continueBasicExpression(memory,{pc:0x5201,sp:0xf000,hl:0xe200,de:0x0028,bc:0,a:14,f:0},{stopAt:[0xc123]});
  assert.equal(state.pc,0xc123);assert.equal(memory.read(0xf3b2),26);
});
