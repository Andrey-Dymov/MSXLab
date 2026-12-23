import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { PrimarySlots } from '../../src/core/primary-slots.mjs';
import { executePrimarySlotAccess } from '../../src/core/bios-primary-access.mjs';

test('primary slots select each 16 KiB page and preserve RAM, ROM and open bus',()=>{
 const ram=new Memory();ram.write(0x1234,0x12);
 const rom={read:()=>0x7e,write(){}};
 const bus=new PrimarySlots([ram,rom,null,new Memory()]);
 assert.equal(bus.read(0x1234),0x12);bus.select(0x01);assert.equal(bus.read(0x1234),0x7e);bus.write(0x1234,0x44);assert.equal(bus.read(0x1234),0x7e);
 bus.select(0x02);assert.equal(bus.read(0x1234),0xff);bus.write(0x1234,0x55);bus.select(0);assert.equal(bus.read(0x1234),0x12);
});
test('primary template rejects inaccessible or self-modifying execution',()=>{
 const slots=Array.from({length:4},()=>new Memory()),bus=new PrimarySlots(slots,0xc0);
 const template=[0xd3,0xa8,0x5e,0x18,0x03,0xd3,0xa8,0x73,0x7a,0xd3,0xa8,0xc9];slots[3].buffer(0xf380,template.length).set(template);
 const regs={pc:0xf385,sp:0xf000,hl:0xf388,de:0xc001,a:0xc0,f:0};
 assert.throws(()=>executePrimarySlotAccess(bus,regs),/modifies/);assert.equal(bus.selection,0xc0);
 assert.throws(()=>executePrimarySlotAccess(bus,{...regs,hl:0x1000,a:0}),/Page 3/);assert.equal(bus.selection,0xc0);
 slots[3].write(0xf380,0);assert.throws(()=>executePrimarySlotAccess(bus,{...regs,hl:0x1000}),/template/);
});
