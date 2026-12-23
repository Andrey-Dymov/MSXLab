import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { outputBasicStatementToken } from '../../src/rom/basic-statement-token-output.mjs';
function memory(count){const m=new Memory();m.write(0xf000,count&255);m.write(0xf001,count>>>8);m.write(0xf002,0);m.write(0xf003,0xe2);return m;}
const state={pc:0x43cc,sp:0xf000,bc:0x1234,de:0x5678,a:0xa1,f:0};
test('ELSE emits statement separator first',()=>{const m=memory(4),s=outputBasicStatementToken(m,state);assert.equal(s.pc,0x4406);assert.equal(m.read(0xe200),0x3a);assert.equal(s.a,0xa1);});
test('CALL emits token and enters CALL operand handling',()=>{const m=memory(4),s=outputBasicStatementToken(m,{...state,a:0xca});assert.equal(s.pc,0x43e0);assert.equal(m.read(0xe200),0xca);});
test('full buffer enters BASIC error',()=>{const m=memory(1),s=outputBasicStatementToken(m,state);assert.equal(s.pc,0x406f);});
