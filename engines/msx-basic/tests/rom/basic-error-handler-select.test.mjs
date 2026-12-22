import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { selectBasicErrorHandler } from '../../src/rom/basic-error-handler-select.mjs';
function memory(){const m=new Memory();m.write(0xf000,0x9a);m.write(0xf001,0xb6);m.write(0xf6af,0x34);m.write(0xf6b0,0x12);return m;}
const state={a:5,f:255,bc:0x1234,de:0x563b,hl:0x9876,sp:0xf000};
test('no ON ERROR handler records error and stops at abort',()=>{const m=memory();m.write(0xf6b3,0xff);m.write(0xf6b4,0xff);const s=selectBasicErrorHandler(m,state);assert.equal(s.pc,0x40d3);assert.equal(m.read(0xf414),0x3b);assert.equal(m.read(0xf6b7),0x34);assert.equal(s.bc,0xb63b);});
test('configured handler receives control and sets ONEFLG',()=>{const m=memory();m.write(0xf6b9,0x34);m.write(0xf6ba,0x12);m.write(0xf6b3,0x56);m.write(0xf6b4,0x34);const s=selectBasicErrorHandler(m,state);assert.equal(s.pc,0x4620);assert.equal(s.hl,0x1234);assert.equal(m.read(0xf6bb),255);assert.equal(m.read(0xf6be),0x56);assert.equal(m.read(0xf6c0),0x34);});
