import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';

const initial = {pc:0x51ad,a:0x7e,f:0,bc:0x1234,de:0xe300,hl:0xe100,sp:0xf000};
function memory() { const m=new Memory(); m.write(0xe101,0x80); return m; }
for (const [name, run] of [['expression',continueBasicExpression],['print',runBasicPrintExecution]]) {
  test(`${name}: H_ISMI continues with machine callback and saved return`, () => {
    const m=memory();m.write(0xff7f,0x32);
    const s=run(m,initial,{stopAt:[0x4055],onFunctionStatementHook:(mem,state)=>{mem.write(0xe2f0,state.a);}});
    assert.equal(s.pc,0x4055);assert.equal(s.sp,0xf000);assert.equal(m.read(0xe2f0),0x80);
    assert.equal(m.read(0xeffe),0xc6);assert.equal(m.read(0xefff),0x51);
  });
  test(`${name}: non-RET H_ISMI remains explicit without callback`, () => {
    const m=memory();m.write(0xff7f,0x32);
    const s=run(m,initial,{stopAt:[0x4055]});assert.equal(s.pc,0xff7f);assert.equal(s.sp,0xeffe);
  });
  test(`${name}: RET H_ISMI reaches syntax error without callback`, () => {
    const m=memory();m.write(0xff7f,0xc9);
    const s=run(m,initial,{stopAt:[0x4055]});assert.equal(s.pc,0x4055);assert.equal(s.sp,0xf000);
  });
}

for (const [name, run] of [['expression',continueBasicExpression],['print',runBasicPrintExecution]]) {
  test(`${name}: H_ISMI can redirect its RET through stack`, () => {
    const m=memory();m.write(0xff7f,0x21);
    const s=run(m,initial,{stopAt:[0xe200],onFunctionStatementHook:(mem,state)=>{const saved=mem.read(state.sp)|(mem.read((state.sp+1)&65535)<<8);mem.write(state.sp,0);mem.write((state.sp+1)&65535,0xe2);state.hl=saved;}});
    assert.equal(s.pc,0xe200);assert.equal(s.hl,0x51c6);assert.equal(s.sp,0xf000);
  });
}
