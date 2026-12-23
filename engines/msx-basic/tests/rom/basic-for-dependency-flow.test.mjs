import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
const initial={pc:0x4880,sp:0xf000,hl:0xe100,de:0xe200,bc:0,a:0,f:0};
test('FOR follows LET to variable lookup',()=>{
  const memory=new Memory();const s=continueBasicExpression(memory,initial,{stopAt:[0x5ea4]});
  assert.equal(s.pc,0x5ea4);assert.equal(s.sp,0xeffe);assert.equal(memory.read(0xeffe),0x83);
});
test('statement skip stops safely for an unknown character hook',()=>{
  const memory=new Memory();memory.write(0xff48,0xc3);
  const s=continueBasicExpression(memory,{...initial,pc:0x485b});assert.equal(s.pc,0x485b);assert.equal(s.sp,0xf000);
});
test('statement skip resumes caller with the standard hook',()=>{
  const memory=new Memory();memory.write(0xff48,0xc9);memory.write(0xe100,65);memory.write(0xe101,58);
  memory.write(0xf000,0x31);memory.write(0xf001,0x45);
  const s=continueBasicExpression(memory,{...initial,pc:0x485b},{stopAt:[0x4531]});
  assert.equal(s.pc,0x4531);assert.equal(s.hl,0xe101);assert.equal(s.sp,0xf002);
});
