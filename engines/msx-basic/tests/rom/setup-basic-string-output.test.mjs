import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { setupBasicStringOutput } from '../../src/rom/setup-basic-string-output.mjs';
test('frees temporary descriptor and prepares output registers',()=>{const m=new Memory();m.write(0xff9d,0xc9);m.write(0xf678,0x7d);m.write(0xf679,0xf6);m.write(0xf67a,3);m.write(0xf67b,1);m.write(0xf67c,0xe1);m.write(0xf7f8,0x7a);m.write(0xf7f9,0xf6);m.write(0xf69b,0);m.write(0xf69c,0xe1);const s=setupBasicStringOutput(m,{pc:0x667b,sp:0xf000,hl:0,bc:0x1234,de:0x5678,a:0,f:0});assert.equal(s.pc,0x6681);assert.equal(s.de>>>8,3);assert.equal(s.bc,0xe101);assert.equal(m.read(0xf678),0x7a);assert.equal(m.read(0xf69b),3);});
