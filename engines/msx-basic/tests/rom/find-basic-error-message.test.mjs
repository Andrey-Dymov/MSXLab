import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { findBasicErrorMessage } from '../../src/rom/find-basic-error-message.mjs';
test('scans requested messages and prepares line on stack',()=>{const m=new Memory();m.write(0xff48,0xc9);for(const [i,v] of [65,0,66,0,67,0].entries())m.write(0xe100+i,v);m.write(0xf6b3,0x34);m.write(0xf6b4,0x12);const s=findBasicErrorMessage(m,{a:0,f:0,bc:0x1234,de:0x5602,hl:0xe100,sp:0xf000});assert.equal(s.hl,0xe104);assert.equal(s.de&255,0);assert.equal(s.pc,0xff02);assert.equal(s.sp,0xeffc);assert.deepEqual([m.read(0xeffc),m.read(0xeffd),m.read(0xeffe),m.read(0xefff)],[0,0x41,0x34,0x12]);});
