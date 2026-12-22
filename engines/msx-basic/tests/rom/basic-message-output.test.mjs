import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { beginBasicMessageOutput } from '../../src/rom/basic-message-output.mjs';
function memory(text){const m=new Memory();m.write(0xff48,0xc9);m.write(0xff9d,0xc9);m.write(0xf678,0x7a);m.write(0xf679,0xf6);m.write(0xf69b,0);m.write(0xf69c,0xe0);m.write(0xf000,0x23);m.write(0xf001,0xc1);for(const [i,v] of text.entries())m.write(0xe100+i,v);return m;}
const state={pc:0x6678,sp:0xf000,hl:0xe100,bc:0x1234,de:0x5678,a:0,f:0};
test('nonempty message reaches OUTDO with first character',()=>{const m=memory([65,66,0]),s=beginBasicMessageOutput(m,state);assert.equal(s.pc,0x18);assert.equal(s.a,65);assert.equal(s.bc,0xe100);assert.equal(s.de>>>8,2);});
test('empty message returns without output',()=>{const m=memory([0]),s=beginBasicMessageOutput(m,state);assert.equal(s.pc,0xc123);assert.equal(s.sp,0xf002);});
