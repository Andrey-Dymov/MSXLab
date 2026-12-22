import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { beginEndPrinterOutput } from '../../src/rom/end-printer-output.mjs';
test('no pending printer line returns directly',()=>{const m=new Memory();m.write(0xf416,1);m.write(0xf000,0x23);m.write(0xf001,0xc1);assert.deepEqual(beginEndPrinterOutput(m,{a:5,f:255,sp:0xf000}),{a:0,f:0x44,sp:0xf002,pc:0xc123});assert.equal(m.read(0xf416),0);});
test('pending line enters BIOS for carriage return with nested return addresses',()=>{const m=new Memory();m.write(0xf415,3);const s=beginEndPrinterOutput(m,{a:0,f:0,sp:0xf000});assert.equal(s.pc,0xa5);assert.equal(s.a,13);assert.equal(s.sp,0xeffc);assert.deepEqual([m.read(0xeffc),m.read(0xeffd),m.read(0xeffe),m.read(0xefff)],[0x1f,0x73,0x12,0x73]);});
