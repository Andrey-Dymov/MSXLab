import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicTokenizerLiteral } from '../../src/rom/basic-tokenizer-literal.mjs';
const base={pc:0x42e9,sp:0xf000,hl:0xe100,bc:315,de:0xe200,a:32,f:0};
test('copies space then returns to tokenizer loop',()=>{const m=new Memory(),s=stepBasicTokenizerLiteral(m,base);assert.equal(s.pc,0x42c2);assert.equal(m.read(0xe200),32);assert.equal(s.bc,314);});
test('copies quoted text until closing quote',()=>{const m=new Memory();for(const [i,v] of [34,65,66,34,0].entries())m.write(0xe100+i,v);const s=stepBasicTokenizerLiteral(m,{...base,pc:0x4316,a:34});assert.equal(s.pc,0x42e9);assert.equal(s.hl,0xe103);assert.deepEqual([m.read(0xe200),m.read(0xe201),m.read(0xe202)],[34,65,66]);});
test('REM copies to end of line',()=>{const m=new Memory();for(const [i,v] of [0x8f,65,66,0].entries())m.write(0xe100+i,v);const s=stepBasicTokenizerLiteral(m,{...base,a:0x8f});assert.equal(s.pc,0x42c6);assert.deepEqual([m.read(0xe200),m.read(0xe201),m.read(0xe202)],[0x8f,65,66]);});
