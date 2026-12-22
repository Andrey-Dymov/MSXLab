import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { enterBasicError } from '../../src/rom/basic-error-entry.mjs';
const regs={a:23,f:255,bc:0x1234,de:0x5609,hl:0x9876,sp:0xf000};
function memory(){const m=new Memory();m.write(0xffb1,0xc9);m.write(0xf6b1,0x34);m.write(0xf6b2,0xe2);return m;}
test('direct mode keeps DOT and sets stack reset continuation',()=>{const m=memory();m.write(0xf41c,255);m.write(0xf41d,255);m.write(0xf6b5,0xa5);const s=enterBasicError(m,regs);assert.equal(s.pc,0x62f0);assert.equal(s.bc,0x40a4);assert.equal(s.hl,0xe234);assert.equal(s.a,0);assert.equal(s.f,0x50);assert.equal(m.read(0xf6b5),0xa5);assert.equal(s.iff1,true);});
test('restores VAL character and records program line',()=>{const m=memory();m.write(0xf419,0);m.write(0xf41a,0xe1);m.write(0xf41b,65);m.write(0xf41c,0x34);m.write(0xf41d,0x12);const s=enterBasicError(m,regs);assert.equal(m.read(0xe100),65);assert.equal(m.read(0xf419),0);assert.equal(m.read(0xf41a),0);assert.equal(m.read(0xf6b3),0x34);assert.equal(m.read(0xf6b5),0x34);assert.equal(s.a,0x11);});
test('unconfigured machine hook does not execute silently',()=>{const m=memory();m.write(0xffb1,0);assert.throws(()=>enterBasicError(m,regs),/H_ERRO/);});
