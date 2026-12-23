import test from 'node:test';
import assert from 'node:assert/strict';
import { createBasicSlotEnvironment, Memory } from '../../src/index.mjs';

test('BASIC data follows explicitly selected primary ROM slot without mutation', () => {
  const backing = new Memory(), ram = new Memory();
  backing.write(0x555a, 0x77); ram.write(0x555a, 0x42);
  const writes = [];
  const rom = { read: address => backing.read(address), write: (...args) => writes.push(args) };
  const env = createBasicSlotEnvironment({ slots: [rom, ram, null, null], basicRomSlot: 0 });
  assert.equal(env.memory.read(0x555a), 'U'.charCodeAt(0));
  assert.equal(backing.read(0x555a), 0x77);
  env.memory.write(0x555a, 0x33);
  assert.deepEqual(writes, [[0x555a, 0x33]]);
  assert.equal(env.memory.read(0x555a), 'U'.charCodeAt(0));
  assert.equal(env.memory.read(0x556a), backing.read(0x556a));
  env.memory.select(0x04); // page 1 belongs to RAM, not the BASIC ROM slot
  assert.equal(env.memory.read(0x555a), 0x42);
  env.memory.write(0x555a, 0x99);
  assert.equal(ram.read(0x555a), 0x99);
  assert.equal(backing.read(0x555a), 0x77);
  assert.equal(env.memory.read(0x5559), ram.read(0x5559));
});

test('requires an explicitly designated existing BASIC ROM slot', () => {
  assert.throws(() => createBasicSlotEnvironment(), TypeError);
  assert.throws(() => createBasicSlotEnvironment({ slots: [null,null,null,null], basicRomSlot: 0 }), TypeError);
  assert.throws(() => createBasicSlotEnvironment({ slots: [null,null,null,null], basicRomSlot: 4 }), RangeError);
});
