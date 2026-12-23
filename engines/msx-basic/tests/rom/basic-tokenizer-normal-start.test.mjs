import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { beginBasicNormalToken } from '../../src/rom/basic-tokenizer-normal-start.mjs';
const base={sp:0xf000,hl:0xe100,bc:315,de:0xf41f,a:65,f:0};
test('letter goes to keyword lookup hook with uppercase A',()=>{const m=new Memory();m.write(0xe100,97);const s=beginBasicNormalToken(m,{...base,a:97});assert.equal(s.pc,0xff25);assert.equal(s.a,65);});
test('question mark enters PRINT token branch',()=>{const m=new Memory();m.write(0xe100,63);const s=beginBasicNormalToken(m,{...base,a:63});assert.equal(s.pc,0x43a3);assert.equal(s.a,0x91);});
test('high byte skips to next source character',()=>{const m=new Memory();const s=beginBasicNormalToken(m,{...base,a:0x80});assert.equal(s.pc,0x42c2);assert.equal(s.hl,0xe101);});
