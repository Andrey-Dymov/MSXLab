import test from 'node:test';
import assert from 'node:assert/strict';
import {createMsxVideo} from '../../src/experiments/application-basic/port6502/msx-video.mjs';

// Original PAL BIOS SCREEN 2 / CLS comparison: see application-basic-screen2-device-check.mjs.
test('SCREEN 2 initializes VRAM and sprite attributes as the MSX1 BIOS', () => {
  const v=createMsxVideo(); v.screen2(0,15,4,1);
  assert.deepEqual(Array.from(v.chip.state.registers.slice(0,8)),[2,224,6,255,3,54,7,1]);
  for(let i=0;i<0x1800;i++) { assert.equal(v.read(i),0); assert.equal(v.read(0x2000+i),4); }
  for(let i=0;i<0x300;i++) assert.equal(v.read(0x1800+i),i&255);
  for(let i=0;i<32;i++) assert.deepEqual(Array.from({length:4},(_,j)=>v.read(0x1b00+i*4+j)),[209,0,i,15]);
});

test('CLS clears the graphic pattern and assigns only the background colour', () => {
  const v=createMsxVideo(); v.screen2(0,15,4,1);
  v.write(0,0xff);v.write(0x2000,0xf4);v.clearScreen2(3,4);
  assert.equal(v.read(0),0);assert.equal(v.read(0x2000),4);assert.equal(v.register(7),1);
});
