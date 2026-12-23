import assert from 'node:assert/strict';
import test from 'node:test';
import { negateIntegerWord } from '../../src/rom/negate-integer-word.mjs';
import { negateBasicInteger } from '../../src/rom/basic-integer-negate.mjs';
import { Memory } from '../../src/core/memory.mjs';

// Instruction-level reference for XOR A; SUB L; SBC A,H.
function original(value) {
  const subtract = (a,b,carry=0) => {
    const difference=a-b-carry, result=difference&255;
    return { result, flags:(result&0xa8)|(result===0?0x40:0)
      |((a^b^difference)&0x10)|(((a^b)&(a^result)&0x80)?4:0)
      |2|(difference<0?1:0) };
  };
  const lo=subtract(0,value&255);
  const hi=subtract(0,value>>>8,lo.flags&1);
  return {value:(hi.result<<8)|lo.result,flags:hi.flags};
}

test('all 65536 words preserve the original result, flags, and ROM adapter contract', () => {
  const memory=new Memory();
  const originalMemory=Uint8Array.from(memory.buffer(0,0x10000));
  for(let value=0;value<=0xffff;value++){
    const expected=original(value);
    assert.deepEqual(negateIntegerWord(value),expected,`word ${value}`);
    const input={pc:0x3221,hl:value,bc:0xabcd,de:0x1234,a:0x55,f:value&255,sp:0xf000,ix:0x4567,iy:0x89ab};
    const result=negateBasicInteger(memory,input);
    assert.deepEqual(result,{...input,pc:0x2f99,hl:expected.value,a:expected.value>>>8,f:expected.flags,bc:0xab00},`adapter ${value}`);
  }
  assert.deepEqual(memory.buffer(0,0x10000),originalMemory);
});

test('word API accepts raw 16-bit values and rejects invalid input',()=>{
  assert.equal(negateIntegerWord(0x8000).value,0x8000);
  assert.equal(negateIntegerWord(0xffff).value,1);
  for(const value of [-1,0x10000,1.5,NaN,'1'])assert.throws(()=>negateIntegerWord(value),RangeError);
});
