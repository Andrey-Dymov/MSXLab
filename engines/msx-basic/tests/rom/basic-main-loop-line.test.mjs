import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicMainLoopLine } from '../../src/rom/basic-main-loop-line.mjs';
const base={pc:0x4173,sp:0xf000,hl:0xe100,bc:0x1234,de:0x5678,a:0,f:0};
test('empty input restarts main loop',()=>{const m=new Memory();m.write(0xff48,0xc9);m.write(0xe101,0);const s=stepBasicMainLoopLine(m,base);assert.equal(s.pc,0x4134);});
test('nonempty input reaches line encoding after line number parsing',()=>{const m=new Memory();m.write(0xff48,0xc9);m.write(0xe101,65);const s=stepBasicMainLoopLine(m,base);assert.equal(s.pc,0x42b2);assert.equal(s.de,0);});
test('direct statement clears automatic mode after H_DIRD',()=>{const m=new Memory();m.write(0xf6aa,1);const s=stepBasicMainLoopLine(m,{...base,pc:0x41ab,f:0});assert.equal(s.pc,0x6d48);assert.equal(m.read(0xf6aa),0);});
