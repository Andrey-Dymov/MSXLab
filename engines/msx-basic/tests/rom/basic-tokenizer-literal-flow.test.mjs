import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { tokenizeBasicLiteralFlow } from '../../src/rom/basic-tokenizer-literal-flow.mjs';
function memory(text){const m=new Memory();m.write(0xff20,0xc9);m.write(0xf000,0x23);m.write(0xf001,0xc1);for(const [i,v] of [...text].entries())m.write(0xe100+i,v.charCodeAt(0));m.write(0xe100+text.length,0);return m;}
const state={pc:0x42b2,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe200,a:0,f:0};
test('tokenizes a quoted literal and trailing spaces using ROM stages',()=>{const m=memory('"AB" '),s=tokenizeBasicLiteralFlow(m,state);assert.equal(s.pc,0xc123);assert.deepEqual(Array.from(m.buffer(0xf41f,8)),[34,65,66,34,32,0,0,0]);});
test('keyword search yields the H_CRUS hook when it is not supplied',()=>{const m=memory('PRINT 1'),s=tokenizeBasicLiteralFlow(m,state);assert.equal(s.pc,0xff25);assert.equal(s.a,80);});

test('recognized PRINT statement emits its token and terminates',()=>{const m=memory('?');m.write(0xff2f,0xc9);m.write(0x43b5,0);m.write(0xf000,0x3b);m.write(0xf001,1);m.write(0xf002,0x1f);m.write(0xf003,0xf4);m.write(0xf004,0x23);m.write(0xf005,0xc1);const s=tokenizeBasicLiteralFlow(m,{...state,pc:0x43a3,a:0x91});assert.equal(s.pc,0xc123);assert.equal(m.read(0xf41f),0x91);});
