import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { startBasicTokenizer } from '../../src/rom/start-basic-tokenizer.mjs';
const base={pc:0x42b2,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe200,a:5,f:255};
function memory(c){const m=new Memory();m.write(0xff20,0xc9);m.write(0xf000,0x23);m.write(0xf001,0xc1);m.write(0xe100,c);return m;}
test('empty input produces empty tokenized line',()=>{const m=memory(0),s=startBasicTokenizer(m,base);assert.equal(s.pc,0xc123);assert.equal(s.bc,5);assert.equal(s.hl,0xf41e);});
test('ordinary input reaches tokenizer classification branch',()=>{const m=memory(65),s=startBasicTokenizer(m,base);assert.equal(s.pc,0x4326);assert.equal(s.a,65);assert.equal(s.de,0xf41f);});
