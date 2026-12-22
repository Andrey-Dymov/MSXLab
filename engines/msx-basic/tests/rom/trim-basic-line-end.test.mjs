import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { trimBasicLineEnd } from '../../src/rom/trim-basic-line-end.mjs';
test('removes spaces, tabs and line feeds backwards',()=>{const m=new Memory();for(const [i,v] of [65,32,9,10].entries())m.write(0xe100+i,v);m.write(0xf000,0x23);m.write(0xf001,0xc1);const s=trimBasicLineEnd(m,{hl:0xe104,sp:0xf000,a:0,f:0});assert.equal(s.hl,0xe101);assert.equal(s.a,65);assert.equal(s.pc,0xc123);});
test('carriage return is not trimmed',()=>{const m=new Memory();m.write(0xe100,13);const s=trimBasicLineEnd(m,{hl:0xe101,sp:0xf000,a:0,f:0});assert.equal(s.hl,0xe101);assert.equal(s.a,13);});
