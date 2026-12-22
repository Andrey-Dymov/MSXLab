import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { warmRestartBasic } from '../../src/rom/basic-warm-restart.mjs';
import { stepBasicPrompt } from '../../src/rom/basic-prompt.mjs';
function memory(){const m=new Memory();m.write(0xfeda,0xc9);m.write(0xff5c,0xc9);m.write(0xff48,0xc9);m.write(0xff9d,0xc9);m.write(0xf6b1,0);m.write(0xf6b2,0xe5);m.write(0xf000,0x23);m.write(0xf001,0xc1);return m;}
const state={pc:0x409b,sp:0xf000,hl:0,bc:0x1234,de:0x5678,a:0,f:0};
test('warm restart resets stack and returns to prompt entry',()=>{const m=memory(),s=warmRestartBasic(m,state);assert.equal(s.pc,0x411e);assert.equal(s.sp,0xe4fe);assert.equal(s.bc,0x411e);});
test('prompt removes stack terminator and calls TOTEXT',()=>{const m=memory();m.write(0xf000,0x34);m.write(0xf001,0x12);const s=stepBasicPrompt(m,{...state,pc:0x411e});assert.equal(s.bc,0x1234);assert.equal(s.pc,0xd2);assert.equal(s.sp,0xf000);});
test('nonempty output line requests newline',()=>{const m=memory();m.write(0xf661,1);const s=stepBasicPrompt(m,{...state,pc:0x412b});assert.equal(s.pc,0x7328);});
