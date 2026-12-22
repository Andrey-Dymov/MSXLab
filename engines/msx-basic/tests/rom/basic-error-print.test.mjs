import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicErrorPrint } from '../../src/rom/basic-error-print.mjs';
const base={pc:0x4110,sp:0xf000,hl:0xe100,a:0,f:0};
test('starts with beep via OUTDO',()=>{const m=new Memory(),s=stepBasicErrorPrint(m,base);assert.equal(s.pc,0x18);assert.equal(s.a,7);assert.equal(s.sp,0xeffe);});
test('prints program line only outside direct mode',()=>{const m=new Memory();m.write(0xf000,0x34);m.write(0xf001,0x12);let s=stepBasicErrorPrint(m,{...base,pc:0x4116});assert.equal(s.pc,0x340a);assert.equal(s.hl,0x1234);m.write(0xf000,255);m.write(0xf001,255);s=stepBasicErrorPrint(m,{...base,pc:0x4116});assert.equal(s.pc,0x411f);assert.equal(s.a,0xc1);});
