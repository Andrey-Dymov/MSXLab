import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { formatBasicDecimalExponent, finishBasicFormatExponent } from '../../src/rom/basic-number-format-exponent.mjs';

test('decimal exponent semantic API agrees with ROM adapter throughout normal range', () => {
  for(let n=-99;n<=99;n++) {
    const memory=new Memory();memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
    const state=finishBasicFormatExponent(memory,{pc:0x34d6,a:n&255,f:n<0?0x80:0,hl:0xe100,bc:0x1234,de:0,sp:0xf000});
    const bytes=Array.from(memory.buffer(0xe100,4));
    assert.equal(formatBasicDecimalExponent(n),String.fromCharCode(...bytes),String(n));
    assert.equal(memory.read(0xe104),0);assert.equal(state.de,0xe104);
  }
  assert.equal(formatBasicDecimalExponent(-3),'E-03');
  assert.equal(formatBasicDecimalExponent(12),'E+12');
  for(const v of [-100,100,1.5,NaN])assert.throws(()=>formatBasicDecimalExponent(v),RangeError);
});
