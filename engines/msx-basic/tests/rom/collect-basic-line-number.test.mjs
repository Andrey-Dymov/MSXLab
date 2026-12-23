import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { collectBasicLineNumber } from '../../src/rom/collect-basic-line-number.mjs';
function memory(text){const m=new Memory();m.write(0xff48,0xc9);m.write(0xf000,0x23);m.write(0xf001,0xc1);for(const [i,v] of [...text].entries())m.write(0xe100+i,v.charCodeAt(0));m.write(0xe100+text.length,0);return m;}
const state={pc:0x4769,sp:0xf000,hl:0xe100,bc:0x1234,de:0x5678,a:0,f:0};
test('collects decimal digits until the next character',()=>{const m=memory('123 X'),s=collectBasicLineNumber(m,state);assert.equal(s.de,123);assert.equal(s.a,88);assert.equal(s.pc,0xc123);assert.equal(s.hl,0xe104);});
test('reports overflow using carry and leaves the next digit',()=>{const m=memory('65536X'),s=collectBasicLineNumber(m,state);assert.equal(s.de,6553);assert.equal(s.a,54);assert.equal(s.f&1,1);assert.equal(s.hl,0xe104);});
test('DOT entry retrieves current line',()=>{const m=memory('.X');m.write(0xf6b5,0x34);m.write(0xf6b6,0x12);const s=collectBasicLineNumber(m,{...state,pc:0x475f});assert.equal(s.de,0x1234);assert.equal(s.a,88);});
