import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';

for (const [name, run] of [['expression', continueBasicExpression], ['print', runBasicPrintExecution]]) {
  const state = {pc:0x51cc,a:20,f:0,bc:0x1234,de:20,hl:0xe100,sp:0xf000};
  test(`${name}: WIDTH executes callback and returns when width is unchanged`, () => {
    const memory=new Memory(); memory.write(0xff84,0x32); memory.write(0xf3b0,20);
    memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
    const actual=run(memory,state,{stopAt:[0xc123],onWidthHook:(mem,s)=>mem.write(0xe2f0,s.a)});
    assert.equal(actual.pc,0xc123);assert.equal(actual.sp,0xf002);assert.equal(memory.read(0xe2f0),20);
  });
  test(`${name}: WIDTH leaves unknown hook as explicit boundary`, () => {
    const memory=new Memory();memory.write(0xff84,0x32);
    const actual=run(memory,state);assert.equal(actual.pc,0xff84);assert.equal(actual.sp,0xeffe);
  });
}
