import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { beginBasicErrorMessageOutput } from '../../src/rom/basic-error-message-output.mjs';
test('error message reaches OUTDO and keeps the BASIC line on stack',()=>{const m=new Memory();m.write(0xff48,0xc9);m.write(0xff9d,0xc9);m.write(0xf678,0x7a);m.write(0xf679,0xf6);m.write(0xf69b,0);m.write(0xf69c,0xe0);m.write(0xf000,0x34);m.write(0xf001,0x12);m.write(0xe100,65);m.write(0xe101,0);const s=beginBasicErrorMessageOutput(m,{pc:0x4113,sp:0xf000,hl:0xe100,bc:0x1234,de:0x5678,a:0,f:0});assert.equal(s.pc,0x18);assert.equal(s.a,65);assert.equal(m.read(0xf000),0x34);assert.equal(m.read(0xf001),0x12);});
