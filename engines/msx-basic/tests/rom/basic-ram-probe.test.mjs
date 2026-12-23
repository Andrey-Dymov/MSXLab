import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicRamProbe } from '../../src/rom/basic-ram-probe.mjs';

for (const writable of [true,false]) test(`probe ${writable?'RAM':'ROM'} restores the byte and selects the correct branch`,()=>{
  const memory=new Memory(); memory.write(0xe200,0x55);
  const writes=[];
  const mapped={read:p=>memory.read(p),write:(p,v)=>{writes.push([p,v]);if(writable)memory.write(p,v);}};
  const result=stepBasicRamProbe(mapped,{pc:0x7d60,sp:0xf000,hl:0xe200,bc:0x1234,de:0x5678,a:0,f:0});
  assert.deepEqual(writes,[[0xe200,0xaa],[0xe200,0x55]]);
  assert.equal(memory.read(0xe200),0x55);
  assert.equal(result.pc,writable?0x7d60:0x7d71);
  assert.equal(result.hl,writable?0xe201:0xe200);
});
