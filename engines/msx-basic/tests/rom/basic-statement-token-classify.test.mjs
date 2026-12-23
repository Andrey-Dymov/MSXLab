import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { classifyBasicStatementToken } from '../../src/rom/basic-statement-token-classify.mjs';
const base={pc:0x43a3,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe200,a:0x89,f:0};
test('requests H_NTFN with original AF on stack',()=>{const m=new Memory(),s=classifyBasicStatementToken(m,base);assert.equal(s.pc,0xff2f);assert.equal(s.sp,0xeffc);});
test('GOTO enables line-number tokenization',()=>{const m=new Memory();m.write(0x43b5,0x89);m.write(0x43b6,0);m.write(0xf000,0x55);m.write(0xf001,0x89);const s=classifyBasicStatementToken(m,{...base,pc:0x43a7});assert.equal(s.pc,0x43cc);assert.equal(m.read(0xf665),1);assert.equal(s.a,0x89);assert.equal(s.f,0x55);});
test('ordinary operator leaves number mode off',()=>{const m=new Memory();m.write(0x43b5,0);m.write(0xf000,0x55);m.write(0xf001,0x91);const s=classifyBasicStatementToken(m,{...base,pc:0x43a7,a:0x91});assert.equal(s.pc,0x43cc);assert.equal(m.read(0xf665),0);});
