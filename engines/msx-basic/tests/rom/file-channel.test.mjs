import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { getFileChannel } from '../../src/rom/file-channel.mjs';
function fixture() { const m=new Memory(); m.write(0xf85f,3);m.write(0xf860,0x00);m.write(0xf861,0xe0);m.write(0xe004,0x00);m.write(0xe005,0xe1);m.write(0xf000,0x23);m.write(0xf001,0xc1); return m; }
const regs={a:2,f:0xff,hl:0x1234,de:0x5678,sp:0xf000};
test('closed channel and NLONLY return without device lookup',()=>{const m=fixture();let s=getFileChannel(m,regs);assert.equal(s.hl,0xe100);assert.equal(s.a,0);assert.equal(s.pc,0xc123);m.write(0xf87c,0xff);s=getFileChannel(m,regs);assert.equal(s.a,0);assert.equal(s.pc,0xc123);});
test('open device returns carry; disk path stops before hook',()=>{const m=fixture();m.write(0xe100,1);m.write(0xe104,9);let s=getFileChannel(m,regs);assert.equal(s.hl,0xe100);assert.equal(s.f&1,1);m.write(0xe104,8);s=getFileChannel(m,regs);assert.equal(s.pc,0xfe4e);assert.equal(s.sp,0xeffc);assert.equal(m.read(0xeffc),0x96);assert.equal(m.read(0xeffd),0x6a);});
test('invalid channel branches to BASIC error path',()=>{const m=fixture();const s=getFileChannel(m,{...regs,a:4});assert.equal(s.pc,0x6e7d);assert.equal(s.sp,0xf000);});
