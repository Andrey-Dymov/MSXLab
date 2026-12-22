import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicStringOutput } from '../../src/rom/basic-string-output.mjs';
const base={pc:0x6681,sp:0xf000,bc:0xe100,de:0x0200,a:0,f:0};
test('loads first byte and calls OUTDO',()=>{const m=new Memory();m.write(0xe100,65);const s=stepBasicStringOutput(m,base);assert.equal(s.pc,0x18);assert.equal(s.a,65);assert.equal(s.de,0x0200);assert.equal(s.sp,0xeffe);});
test('empty string returns to caller',()=>{const m=new Memory();m.write(0xf000,0x23);m.write(0xf001,0xc1);const s=stepBasicStringOutput(m,{...base,de:0});assert.equal(s.pc,0xc123);assert.equal(s.sp,0xf002);});
test('carriage return requests output position reset',()=>{const m=new Memory();const s=stepBasicStringOutput(m,{...base,pc:0x6686,a:13});assert.equal(s.pc,0x7331);assert.equal(s.sp,0xeffe);});
