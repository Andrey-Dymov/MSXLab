import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { closeBasicChannel } from '../../src/rom/close-basic-channel.mjs';
function memory(){const m=new Memory();m.write(0xf85f,3);m.write(0xf860,0);m.write(0xf861,0xe0);m.write(0xe000,0);m.write(0xe001,0xe1);m.write(0xf000,0x23);m.write(0xf001,0xc1);m.write(0xf6a7,0x34);m.write(0xf6a8,0x12);return m;}
const state={pc:0x6d7b,sp:0xf000,hl:0xabcd,bc:0x1234,de:0x5678,a:9,f:255};
test('closed channel returns with TEMP pointer',()=>{const m=memory(),s=closeBasicChannel(m,state);assert.equal(s.pc,0xc123);assert.equal(s.hl,0x1234);assert.equal(s.sp,0xf002);});
test('loading flag keeps channel open',()=>{const m=memory();m.write(0xf87c,1);m.write(0xe100,1);const s=closeBasicChannel(m,state);assert.equal(s.pc,0xc123);assert.equal(m.read(0xe100),1);});
test('open device reaches dispatcher',()=>{const m=memory();m.write(0xe100,1);m.write(0xe104,9);const s=closeBasicChannel(m,state);assert.equal(s.pc,0x6f8f);assert.equal(s.a,2);});
