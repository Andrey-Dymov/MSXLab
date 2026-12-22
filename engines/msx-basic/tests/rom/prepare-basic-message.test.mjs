import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { prepareBasicMessage } from '../../src/rom/prepare-basic-message.mjs';
test('creates a temporary descriptor for a message and reaches printing continuation',()=>{const m=new Memory();m.write(0xf678,0x7a);m.write(0xf679,0xf6);for(const [i,v] of [65,66,0].entries())m.write(0xe100+i,v);const s=prepareBasicMessage(m,{pc:0x6678,sp:0xf000,hl:0xe100,bc:0x1234,de:0x5678,a:0,f:0});assert.equal(s.pc,0x667b);assert.equal(s.sp,0xf000);assert.deepEqual([m.read(0xf67a),m.read(0xf67b),m.read(0xf67c)],[2,0,0xe1]);});
