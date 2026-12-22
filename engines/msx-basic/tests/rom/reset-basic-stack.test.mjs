import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { resetBasicStack } from '../../src/rom/reset-basic-stack.mjs';
function memory(){const m=new Memory();m.write(0xfeda,0xc9);m.write(0xff5c,0xc9);m.write(0xf6a7,0x78);m.write(0xf6a8,0x56);return m;}
const state={pc:0x62f0,a:7,f:255,sp:0xf000,hl:0xe500,bc:0x40a4,de:0x1234};
test('reset initializes string and function state and resumes BC',()=>{const m=memory();m.write(0xf6e6,8);const s=resetBasicStack(m,state);assert.equal(s.pc,0x40a4);assert.equal(s.sp,0xe4fe);assert.equal(s.hl,0x5678);assert.equal(m.read(0xf678),0x7a);assert.equal(m.read(0xf679),0xf6);assert.equal(m.read(0xf6e6),0);assert.equal(m.read(0xe4fe),0);assert.equal(m.read(0xe4ff),0);});
test('pending printer output yields before BIOS',()=>{const m=memory();m.write(0xf415,5);const s=resetBasicStack(m,state);assert.equal(s.pc,0xa5);assert.equal(s.a,13);});
test('reset continues after both successful printer BIOS calls',async()=>{const { resumeEndPrinterOutput }=await import('../../src/rom/end-printer-output-resume.mjs');const m=memory();m.write(0xf415,5);let s=resetBasicStack(m,state);for(let n=0;n<2;n++){assert.equal(s.pc,0xa5);s.pc=m.read(s.sp)|(m.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;s.f&=0xfe;s=resumeEndPrinterOutput(m,s);}assert.equal(s.pc,0x62fd);s=resetBasicStack(m,s);assert.equal(s.pc,0x40a4);assert.equal(m.read(0xf415),0);assert.equal(m.read(0xf864),0);});
