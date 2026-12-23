import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
const initial={pc:0x73e5,sp:0xf000,hl:0xe200,de:0,bc:0,a:0,f:0};
test('PLAY hook remains a boundary when machine code replaces default RET',()=>{
  const memory=new Memory();memory.write(0xffc5,0xc3);
  const state=continueBasicExpression(memory,initial);
  assert.equal(state.pc,0xffc5);assert.equal(state.sp,0xeffe);
});
test('PLAY hook supports a supplied implementation',()=>{
  const memory=new Memory();memory.write(0xffc5,0xc3);let called=0;
  const state=continueBasicExpression(memory,initial,{onPlayHook:(m,s)=>{called++;m.write(0xe001,42);s.a=7;},stopAt:[0x73fd]});
  assert.equal(called,1);assert.equal(memory.read(0xe001),42);assert.equal(state.pc,0x73fd);
});
