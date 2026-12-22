import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { restoreScreenOutput } from '../../src/rom/restore-screen-output.mjs';
test('disables printer and file output while preserving HL',()=>{const m=new Memory();m.write(0xff5c,0xc9);m.write(0xf416,7);m.write(0xf864,8);m.write(0xf865,9);m.write(0xf000,0x23);m.write(0xf001,0xc1);const s=restoreScreenOutput(m,{a:1,f:255,hl:0x1234,sp:0xf000});assert.deepEqual(s,{a:0,f:0x44,hl:0x1234,sp:0xf002,pc:0xc123});assert.deepEqual([m.read(0xf416),m.read(0xf864),m.read(0xf865)],[0,0,0]);});
test('unknown hook requires machine implementation',()=>assert.throws(()=>restoreScreenOutput(new Memory(),{a:0,f:0,hl:0,sp:0xf000}),/H_FINP/));
