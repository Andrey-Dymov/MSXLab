import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { writeBasicTokenByte } from '../../src/rom/basic-token-buffer-write.mjs';
const base={sp:0xf000,bc:2,de:0xe100,a:65,f:255};
test('writes a byte and returns while space remains',()=>{const m=new Memory();m.write(0xf000,0x23);m.write(0xf001,0xc1);const s=writeBasicTokenByte(m,base);assert.equal(m.read(0xe100),65);assert.equal(s.pc,0xc123);assert.equal(s.bc,1);});
test('last byte triggers buffer overflow error',()=>{const m=new Memory(),s=writeBasicTokenByte(m,{...base,bc:1});assert.equal(m.read(0xe100),65);assert.equal(s.pc,0x406f);assert.equal(s.de,0xe119);});
