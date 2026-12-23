import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { createWebMsxVdpRegisterBiosHandler } from '../../src/core/webmsx-vdp-register-bios.mjs';

test('WRTVDP writes the control port, updates shadow and returns', () => {
  const writes=[]; const machine={vdp:{input98(){},input99(){},output98(){},output99(v){writes.push(v);}},psg:{inputA2(){},outputA0(){},outputA1(){}}};
  const memory=new Memory(); memory.write(0xf000,0x34);memory.write(0xf001,0x12);
  const handler=createWebMsxVdpRegisterBiosHandler(machine);
  const state=handler(0x0047,{pc:0x0047,a:0,f:0,bc:0xf107,de:0,hl:0x2468,sp:0xf000},memory);
  assert.deepEqual(writes,[0xf1,0x87]);assert.equal(memory.read(0xf3e6),0xf1);
  assert.equal(state.pc,0x1234);assert.equal(state.hl,0x2468);assert.equal(state.bc,7);assert.equal(state.iff1,true);assert.equal(state.iff2,true);
  assert.throws(()=>handler(0x004a,{...state,pc:0x004a},memory),/Unsupported BIOS/);
});
