import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicApostropheToken } from '../../src/rom/basic-apostrophe-token.mjs';
import { classifyBasicRadixPrefix } from '../../src/rom/basic-radix-prefix.mjs';
const base={sp:0xf000,hl:0xe100,bc:315,de:0xe200,a:0xe6,f:0};
test('apostrophe emits colon and REM before literal processing',()=>{const m=new Memory(),s=processBasicApostropheToken(m,base);assert.equal(s.pc,0x4318);assert.deepEqual([m.read(0xe200),m.read(0xe201)],[0x3a,0x8f]);});
test('hex and octal radix follow original letter comparison',()=>{const m=new Memory();m.write(0xff48,0xc9);m.write(0xe101,104);let s=classifyBasicRadixPrefix(m,{...base,a:0x26});assert.equal(s.pc,0x44d2);assert.equal(s.a,12);m.write(0xe101,79);s=classifyBasicRadixPrefix(m,{...base,a:0x26});assert.equal(s.a,11);});
