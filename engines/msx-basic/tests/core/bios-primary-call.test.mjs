import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { PrimarySlots } from '../../src/core/primary-slots.mjs';
import { beginPrimarySlotCall, finishPrimarySlotCall } from '../../src/core/bios-primary-call.mjs';
const template=[0xd3,0xa8,0x08,0xcd,0x98,0xf3,0x08,0xf1,0xd3,0xa8,0x08,0xc9,0xdd,0xe9];
function fixture(){const slots=Array.from({length:4},()=>new Memory());slots[3].buffer(0xf38c,14).set(template);slots[3].buffer(0xf000,4).set([0x4d,0xe4,0x57,0xd9]);return new PrimarySlots(slots,0xe4);}
test('CLPRIM exposes the real IX callback and restores slot, return and alternate AF',()=>{const bus=fixture();let s=beginPrimarySlotCall(bus,{pc:0xf38c,sp:0xf000,ix:0xf500,a:0xd5,f:1,af2:0xa1b2});assert.deepEqual(s,{pc:0xf500,sp:0xeffe,ix:0xf500,a:0xa1,f:0xb2,af2:0xd501});assert.equal(bus.selection,0xd5);s=finishPrimarySlotCall(bus,{...s,pc:0xf392,sp:0xf000,a:0xc3});assert.deepEqual(s,{pc:0xd957,sp:0xf004,ix:0xf500,a:0xc3,f:0xb2,af2:0xe44d});assert.equal(bus.selection,0xe4);});
test('CLPRIM rejects mappings or stack writes that invalidate running code',()=>{assert.throws(()=>beginPrimarySlotCall(fixture(),{pc:0xf38c,sp:0xf000,ix:0xf500,a:0x15,f:1,af2:0}),/Page 3/);assert.throws(()=>beginPrimarySlotCall(fixture(),{pc:0xf38c,sp:0xf390,ix:0xf500,a:0xd5,f:1,af2:0}),/Stack modifies/);});
