import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { ExpandedSlot } from '../../src/core/expanded-slot.mjs';

test('expanded slot maps each page and exposes inverted secondary register', () => {
  const banks=Array.from({length:4},()=>new Memory());
  for(let i=0;i<4;i++) for(const addr of [0x1234,0x5234,0x9234,0xd234]) banks[i].write(addr,0x20+i);
  const slot=new ExpandedSlot(banks); slot.write(0xffff,0xe4);
  assert.equal(slot.read(0xffff),0x1b);
  assert.deepEqual([0x1234,0x5234,0x9234,0xd234].map(a=>slot.read(a)),[0x20,0x21,0x22,0x23]);
  assert.deepEqual(banks.map(b=>b.read(0xffff)),[0,0,0,0]);
  slot.write(0x5234,0x99); assert.equal(banks[1].read(0x5234),0x99);
});
test('missing secondary slots read open bus',()=>{const slot=new ExpandedSlot([null,null,null,null]);assert.equal(slot.read(0),0xff);slot.write(0x2345,42);assert.equal(slot.read(0x2345),0xff);});
