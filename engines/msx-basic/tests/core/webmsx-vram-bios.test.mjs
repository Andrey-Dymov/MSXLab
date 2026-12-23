import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { VdpVram } from '../../src/core/vdp-vram.mjs';
import { createWebMsxVramBiosHandler } from '../../src/core/webmsx-vram-bios.mjs';

function machineWithVdp(vram) {
  return { vdp: { input98: () => vram.read(0x98), input99: () => vram.read(0x99), output98: value => vram.write(0x98,value), output99: value => vram.write(0x99,value) }, psg: { inputA2() {}, outputA0() {}, outputA1() {} } };
}
test('BIOS handler connects RDVRM and WRTVRM and delegates other entries', () => {
  const vram=new VdpVram(), memory=new Memory();
  memory.write(0xf000,0x34);memory.write(0xf001,0x12);
  const seen=[];const handle=createWebMsxVramBiosHandler(machineWithVdp(vram),{onUnhandled:(...args)=>{seen.push(args);return {pc:0x1111};}});
  const state={pc:0x004d,a:0x5a,f:0,bc:0,de:0,hl:0x1234,sp:0xf000};
  const written=handle(state.pc,state,memory);assert.equal(written.pc,0x1234);assert.equal(vram.readVram(0x1234),0x5a);
  const read=handle(0x004a,{...state,pc:0x004a},memory);assert.equal(read.a,0x5a);assert.equal(read.pc,0x1234);
  const other={...state,pc:0x0020};assert.deepEqual(handle(other.pc,other,memory),{pc:0x1111});assert.deepEqual(seen,[[0x0020,other,memory]]);
  assert.throws(()=>handle(0x004a,state,memory),/must match/);
  assert.throws(()=>createWebMsxVramBiosHandler(machineWithVdp(vram),{onUnhandled:3}),TypeError);
  assert.throws(()=>createWebMsxVramBiosHandler(machineWithVdp(vram))(0x0020,other,memory),/Unsupported BIOS/);
});
