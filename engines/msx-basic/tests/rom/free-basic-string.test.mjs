import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { freeBasicString } from '../../src/rom/free-basic-string.mjs';
function memory(){const m=new Memory();m.write(0xff9d,0xc9);m.write(0xf678,0x7d);m.write(0xf679,0xf6);m.write(0xf67a,3);m.write(0xf67b,0x01);m.write(0xf67c,0xe1);m.write(0xf69b,0);m.write(0xf69c,0xe1);m.write(0xf000,0x23);m.write(0xf001,0xc1);return m;}
const state={pc:0x67d7,sp:0xf000,hl:0x1234,bc:0x5678,de:0xf67a,a:0,f:0};
test('frees last temporary descriptor and top string',()=>{const m=memory(),s=freeBasicString(m,state);assert.equal(s.pc,0xc123);assert.equal(m.read(0xf678),0x7a);assert.equal(m.read(0xf69b),3);assert.equal(m.read(0xf69c),0xe1);});
test('leaves temporary stack unchanged for another descriptor',()=>{const m=memory(),s=freeBasicString(m,{...state,de:0xf680});assert.equal(s.pc,0xc123);assert.equal(m.read(0xf678),0x7d);assert.equal(s.hl,0xf680);});
