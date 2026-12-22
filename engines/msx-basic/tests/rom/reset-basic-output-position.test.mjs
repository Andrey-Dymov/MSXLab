import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { resetBasicOutputPosition } from '../../src/rom/reset-basic-output-position.mjs';
const base={pc:0x7334,sp:0xf000,a:2,f:0x40};
function memory(){const m=new Memory();m.write(0xf000,0x23);m.write(0xf001,0xc1);m.write(0xf661,9);m.write(0xf415,8);return m;}
test('BIOS file output leaves screen and printer positions intact',()=>{const m=memory(),s=resetBasicOutputPosition(m,{...base,f:0});assert.equal(s.pc,0xc123);assert.equal(m.read(0xf661),9);assert.equal(m.read(0xf415),8);});
test('screen or printer position is cleared',()=>{const m=memory();resetBasicOutputPosition(m,base);assert.equal(m.read(0xf661),0);m.write(0xf416,1);resetBasicOutputPosition(m,base);assert.equal(m.read(0xf415),0);});
test('entry calls BIOS ISFLIO',()=>{const m=memory(),s=resetBasicOutputPosition(m,{...base,pc:0x7331});assert.equal(s.pc,0x14a);assert.equal(s.sp,0xeffe);});
