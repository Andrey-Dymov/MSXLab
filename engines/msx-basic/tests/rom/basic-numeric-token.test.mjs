import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicNumericToken } from '../../src/rom/basic-numeric-token.mjs';

test('number parsing boundary preserves the original call stack',()=>{
  const memory=new Memory();memory.write(0xe100,0x33);
  const s=processBasicNumericToken(memory,{pc:0x4457,a:0,f:0,hl:0xe100,bc:15,de:0xe200,sp:0xf000});
  assert.equal(s.pc,0x3299);assert.equal(s.a,0x33);assert.equal(s.sp,0xeffa);
  assert.deepEqual(Array.from(memory.buffer(0xeffa,6)),[0x5d,0x44,15,0,0,0xe2]);
});
test('compact and byte integers use their MSX BASIC token form',()=>{
  for(const [value,bytes] of [[7,[0x18]],[42,[0x0f,42]]]){
    const memory=new Memory();memory.write(0xe100,0x37);memory.write(0xe101,0x58);memory.write(0xf663,2);memory.write(0xf7f8,value);
    memory.write(0xf000,15);memory.write(0xf001,0);memory.write(0xf002,0);memory.write(0xf003,0xe2);
    const s=processBasicNumericToken(memory,{pc:0x445d,a:0,f:0,hl:0xe101,bc:0,de:0,sp:0xf000});
    assert.equal(s.pc,0x42c2);assert.deepEqual(Array.from(memory.buffer(0xe200,bytes.length)),bytes);
  }
});
