import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { resumeEndPrinterOutput } from '../../src/rom/end-printer-output-resume.mjs';
function memory(target){const m=new Memory();m.write(0xf000,target&255);m.write(0xf001,target>>>8);m.write(0xf002,0x23);m.write(0xf003,0xc1);m.write(0xf415,9);return m;}
test('BIOS carry enters device error without popping return',()=>{const m=memory(0x7312);assert.deepEqual(resumeEndPrinterOutput(m,{a:8,f:1,sp:0xf000}),{a:8,f:1,sp:0xf000,pc:0x73b2});});
test('after carriage return requests newline',()=>{const m=memory(0x7312);assert.deepEqual(resumeEndPrinterOutput(m,{a:13,f:0,sp:0xf000}),{a:10,f:0,sp:0xeffe,pc:0xa5});assert.deepEqual([m.read(0xeffe),m.read(0xefff),m.read(0xf000),m.read(0xf001)],[0x1f,0x73,0x17,0x73]);});
test('after newline clears position and returns',()=>{const m=memory(0x7317);assert.deepEqual(resumeEndPrinterOutput(m,{a:10,f:0,sp:0xf000}),{a:0,f:0x44,sp:0xf004,pc:0xc123});assert.equal(m.read(0xf415),0);});
