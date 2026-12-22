import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { redirectFileChannel } from '../../src/rom/redirect-file-channel.mjs';
function fixture() {const m=new Memory();m.write(0xf85f,3);m.write(0xf860,0);m.write(0xf861,0xe0);m.write(0xe004,0);m.write(0xe005,0xe1);m.write(0xf000,0x23);m.write(0xf001,0xc1);return m;}
const regs={a:2,f:0xff,hl:0x1234,de:0x5678,sp:0xf000};
test('closed channel takes error branch',()=>{const m=fixture();const s=redirectFileChannel(m,regs);assert.equal(s.pc,0x6e77);assert.equal(s.sp,0xf000);});
test('open channel stores PTRFIL and enters H_SETF',()=>{const m=fixture();m.write(0xe100,1);m.write(0xe104,9);const s=redirectFileChannel(m,regs);assert.equal(s.pc,0xfe53);assert.equal(s.sp,0xeffe);assert.equal(m.read(0xeffe),0xb6);assert.equal(m.read(0xefff),0x6a);assert.equal(m.read(0xf864),0);assert.equal(m.read(0xf865),0xe1);});
test('disk path preserves nested hook return',()=>{const m=fixture();m.write(0xe100,1);m.write(0xe104,8);const s=redirectFileChannel(m,regs);assert.equal(s.pc,0xfe4e);assert.equal(s.sp,0xeffa);});
