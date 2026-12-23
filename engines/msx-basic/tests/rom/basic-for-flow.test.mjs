import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
test('FOR resumes the overlapping $4555 entry without consuming an extra stack word',()=>{
  const memory=new Memory();memory.write(0xf000,0x78);memory.write(0xf001,0x56);
  const s=continueBasicExpression(memory,{pc:0x4555,sp:0xf000,hl:0x1234,de:0xabcd,bc:0,a:0,f:0},{stopAt:[0x625e]});
  assert.equal(s.hl,0xabcd);assert.equal(s.de,0x1234);assert.equal(s.sp,0xeffe);
});
test('FOR single precision preserves an unknown machine hook as boundary',()=>{
  const memory=new Memory();memory.write(0xf000,0x34);memory.write(0xf001,0x12);memory.write(0xff39,0xc3);
  const s=continueBasicExpression(memory,{pc:0x45c8,sp:0xf000,hl:0,bc:0,de:0,a:0,f:0});
  assert.equal(s.pc,0xff39);
});
