import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { classifyBasicTokenCharacter } from '../../src/rom/basic-tokenizer-classify.mjs';
const base={hl:0xe100,a:65,f:0};
test('quote and space have dedicated paths',()=>{const m=new Memory();assert.equal(classifyBasicTokenCharacter(m,{...base,a:34}).pc,0x4316);assert.equal(classifyBasicTokenCharacter(m,{...base,a:32}).pc,0x42e9);});
test('DATA flag selects literal rather than normal tokenization',()=>{const m=new Memory();m.write(0xe100,65);assert.equal(classifyBasicTokenCharacter(m,base).pc,0x4326);m.write(0xf664,1);assert.equal(classifyBasicTokenCharacter(m,base).pc,0x42e9);});
