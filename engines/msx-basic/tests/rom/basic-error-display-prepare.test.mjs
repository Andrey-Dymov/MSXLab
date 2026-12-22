import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { prepareBasicErrorDisplay } from '../../src/rom/basic-error-display-prepare.mjs';
test('saves message pointer and requests text mode',()=>{const m=new Memory();const s=prepareBasicErrorDisplay(m,{pc:0x4100,sp:0xf000,hl:0xe100,a:1,f:2});assert.equal(s.pc,0xd2);assert.equal(s.sp,0xeffc);assert.deepEqual([m.read(0xeffc),m.read(0xeffd),m.read(0xeffe),m.read(0xefff)],[4,0x41,0,0xe1]);});
test('normal error message proceeds to print',()=>{const m=new Memory();m.write(0xf000,0);m.write(0xf001,0xe1);m.write(0xe100,65);const s=prepareBasicErrorDisplay(m,{pc:0x4104,sp:0xf000,hl:0,a:1,f:2});assert.equal(s.pc,0x4110);assert.equal(s.a,65);assert.equal(s.hl,0xe100);});
test('question mark switches to unprintable error',()=>{const m=new Memory();m.write(0xf000,0);m.write(0xf001,0xe1);m.write(0xe100,63);const s=prepareBasicErrorDisplay(m,{pc:0x4104,sp:0xf000,hl:0,a:1,f:2});assert.equal(s.pc,0x40ec);assert.equal(s.hl,0x3d75);assert.equal(s.sp,0xf004);});
