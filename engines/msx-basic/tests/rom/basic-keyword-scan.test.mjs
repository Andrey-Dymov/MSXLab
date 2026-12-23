import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { scanBasicKeyword } from '../../src/rom/basic-keyword-scan.mjs';
const base={sp:0xf000,hl:0xe100,bc:0x1234,de:0xe200,a:0,f:0};
test('matches ROM-style keyword and invokes H_ISRE',()=>{const m=new Memory();for(const [i,v] of [65,66].entries())m.write(0xe100+i,v);for(const [i,v] of [65,0xc2,0x91].entries())m.write(0xe200+i,v);m.write(0xf000,0);m.write(0xf001,0xe1);const s=scanBasicKeyword(m,base);assert.equal(s.pc,0xff2a);assert.equal(s.a,0x91);assert.equal(s.hl,0xe102);});
test('empty keyword list reaches no-match handler',()=>{const m=new Memory();m.write(0xe100,65);const s=scanBasicKeyword(m,base);assert.equal(s.pc,0x44eb);});
