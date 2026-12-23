import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseAddressSlot } from '../../src/rom/basic-vram-access.mjs';
test('BASE indices select two-byte table entries',()=>{
  assert.equal(baseAddressSlot(0),0xf3b3);
  assert.equal(baseAddressSlot(19),0xf3d9);
  assert.throws(()=>baseAddressSlot(256),RangeError);
});
