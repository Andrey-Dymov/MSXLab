import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { prepareBasicErrorOutput } from '../../src/rom/basic-error-output.mjs';
const base={pc:0x40d3,a:3,f:255,bc:0x123b,de:0x5678,hl:0xf6bb,sp:0xf000};
test('at start of line requests error-pointer hook',()=>{const m=new Memory();m.write(0xf6bb,255);const s=prepareBasicErrorOutput(m,base);assert.equal(s.pc,0xfefd);assert.equal(s.hl,0x3d75);assert.equal(s.de,0x563b);assert.equal(m.read(0xf6bb),0);assert.equal(s.sp,0xeffe);});
test('nonempty output line requests newline first',()=>{const m=new Memory();m.write(0xf661,1);const s=prepareBasicErrorOutput(m,base);assert.equal(s.pc,0x7328);assert.equal(s.sp,0xeffe);});
test('error index mapping follows ROM boundaries',()=>{for(const [code,index] of [[1,1],[25,25],[26,23],[49,23],[50,26],[59,35],[60,23],[255,23]]){const s=prepareBasicErrorOutput(new Memory(),{...base,pc:0x40df,de:0x5600|code});assert.equal(s.pc,0x40f1);assert.equal(s.de&255,index);}});
