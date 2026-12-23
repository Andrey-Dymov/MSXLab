import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicSpecialCharacter } from '../../src/rom/basic-special-character-token.mjs';
const base={pc:0x44a2,sp:0xf000,hl:0xe100,bc:315,de:0xe200,a:0,f:0};
test('special-character table selects token',()=>{const m=new Memory();m.write(0xe100,43);m.write(0x3d26,43);m.write(0x3d27,0xf1);const s=processBasicSpecialCharacter(m,base);assert.equal(s.pc,0x43c8);assert.equal(m.read(0xefff),0xf1);});
test('unrecognized control is replaced by space',()=>{const m=new Memory();m.write(0xe100,2);m.write(0x3d26,0);const s=processBasicSpecialCharacter(m,base);assert.equal(s.pc,0x43c8);assert.equal(m.read(0xefff),32);});
