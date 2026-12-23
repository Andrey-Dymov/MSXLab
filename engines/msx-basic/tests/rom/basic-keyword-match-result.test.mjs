import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicKeywordMatch } from '../../src/rom/basic-keyword-match-result.mjs';
function memory(count){const m=new Memory();m.write(0xf000,count&255);m.write(0xf001,count>>>8);m.write(0xf002,0);m.write(0xf003,0xe2);return m;}
const state={sp:0xf000,bc:0x1234,de:0x5678,a:6,f:0};
test('function token emits FF and the high-bit token',()=>{const m=memory(4),s=processBasicKeywordMatch(m,state);assert.equal(s.pc,0x42c2);assert.deepEqual([m.read(0xe200),m.read(0xe201)],[0xff,0x86]);assert.equal(m.read(0xf665),0);});
test('statement token takes separate path',()=>{const m=memory(4),s=processBasicKeywordMatch(m,{...state,a:0x91});assert.equal(s.pc,0x43a2);assert.equal(s.sp,0xf000);});
test('full buffer reaches BASIC error',()=>{const m=memory(1),s=processBasicKeywordMatch(m,state);assert.equal(s.pc,0x406f);});
