import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicTokenizerLineNumber } from '../../src/rom/basic-tokenizer-line-number.mjs';
function memory(text,count=315){const m=new Memory();m.write(0xff48,0xc9);m.write(0xf000,count&255);m.write(0xf001,count>>>8);m.write(0xf002,0);m.write(0xf003,0xe2);for(const [i,c] of [...text].entries())m.write(0xe100+i,c.charCodeAt(0));m.write(0xe100+text.length,0);return m;}
const state={pc:0x441d,sp:0xf000,hl:0xe100,bc:0x1234,de:0x5678,a:0,f:0};
test('GOTO operand emits line number token and little-endian value',()=>{const m=memory('100 X');m.write(0xf665,1);const s=processBasicTokenizerLineNumber(m,state);assert.equal(s.pc,0x42c2);assert.deepEqual(Array.from(m.buffer(0xe200,3)),[14,100,0]);});
test('normal numbers wait for numeric conversion',()=>{const m=memory('1+1'),s=processBasicTokenizerLineNumber(m,state);assert.equal(s.pc,0x4457);});
test('nonnumeric character goes to special-token lookup',()=>{const m=memory('+'),s=processBasicTokenizerLineNumber(m,state);assert.equal(s.pc,0x44a2);});
