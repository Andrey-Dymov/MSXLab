import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { pushStringDescriptor } from '../../src/rom/push-string-descriptor.mjs';
function memory(){const m=new Memory();m.write(0xf678,0x7a);m.write(0xf679,0xf6);for(const [i,v] of [2,0,0xe1].entries())m.write(0xe100+i,v);m.write(0xf000,0x23);m.write(0xf001,0xc1);return m;}
const state={pc:0x6658,sp:0xf000,hl:0,bc:0x1234,de:0xe100,a:0,f:0};
test('pushes descriptor onto temporary stack',()=>{const m=memory(),s=pushStringDescriptor(m,state);assert.equal(s.pc,0xc123);assert.deepEqual([m.read(0xf67a),m.read(0xf67b),m.read(0xf67c)],[2,0,0xe1]);assert.equal(m.read(0xf678),0x7d);assert.equal(m.read(0xf663),3);});
test('full descriptor stack enters BASIC error',()=>{const m=memory();m.write(0xf678,0x98);const s=pushStringDescriptor(m,state);assert.equal(s.pc,0x406f);assert.equal(s.de,16);});
