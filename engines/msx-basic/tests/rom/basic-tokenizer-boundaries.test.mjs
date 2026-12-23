import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicTokenizerBoundary } from '../../src/rom/basic-tokenizer-boundaries.mjs';
const base={pc:0x42b2,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe200,a:5,f:255};
test('initialization clears flags and enters hook',()=>{const m=new Memory();m.write(0xf665,1);m.write(0xf664,1);const s=stepBasicTokenizerBoundary(m,base);assert.equal(s.pc,0xff20);assert.equal(m.read(0xf665),0);assert.equal(m.read(0xf664),0);});
test('empty input writes BASIC line terminators',()=>{const m=new Memory();m.write(0xf000,0x23);m.write(0xf001,0xc1);m.write(0xf41f,9);const s=stepBasicTokenizerBoundary(m,{...base,pc:0x42bc});assert.equal(s.pc,0xc123);assert.equal(s.bc,5);assert.equal(s.hl,0xf41e);assert.deepEqual([m.read(0xf41f),m.read(0xf420),m.read(0xf421)],[0,0,0]);});
test('nonempty input reaches next original tokenizer stage',()=>{const m=new Memory();m.write(0xe100,65);const s=stepBasicTokenizerBoundary(m,{...base,pc:0x42bc});assert.equal(s.pc,0x42d9);assert.equal(s.a,65);});
