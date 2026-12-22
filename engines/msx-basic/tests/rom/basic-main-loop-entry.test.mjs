import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicMainLoopEntry } from '../../src/rom/basic-main-loop-entry.mjs';
const base={pc:0x4137,sp:0xf000,hl:0x1234,de:0x5678,a:9,f:255};
test('direct mode sets CURLIN and SAVTXT then requests ISFLIO',()=>{const m=new Memory(),s=stepBasicMainLoopEntry(m,base);assert.equal(s.pc,0x14a);assert.deepEqual([m.read(0xf41c),m.read(0xf41d),m.read(0xf6af),m.read(0xf6b0)],[255,255,15,0xf4]);});
test('automatic line mode requests line number printing',()=>{const m=new Memory();m.write(0xf6aa,1);m.write(0xf6ab,0x34);m.write(0xf6ac,0x12);const s=stepBasicMainLoopEntry(m,base);assert.equal(s.pc,0x3412);assert.equal(s.hl,0x1234);});
test('cancelled keyboard input returns to main loop and disables automatic lines',()=>{const m=new Memory();m.write(0xf6aa,1);const s=stepBasicMainLoopEntry(m,{...base,pc:0x4167,f:1});assert.equal(s.pc,0x4134);assert.equal(m.read(0xf6aa),0);});
