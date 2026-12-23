import test from 'node:test';
import assert from 'node:assert/strict';
import { readBasicDrawCommandByte } from '../../src/rom/basic-draw-command-data.mjs';
import { createBasicSlotEnvironment, Memory } from '../../src/index.mjs';

test('DRAW command table is visible only in the selected BASIC ROM slot', () => {
  const backing = new Memory(), ram = new Memory(), writes = [];
  backing.write(0x5d83, 0x11); ram.write(0x5d83, 0x22);
  const rom = { read: address => backing.read(address), write: (...args) => writes.push(args) };
  const env = createBasicSlotEnvironment({ slots: [rom, ram, null, null], basicRomSlot: 0 });
  assert.equal(env.memory.read(0x5d83), 0x80 | 'U'.charCodeAt(0));
  assert.equal(env.memory.read(0x5d84) | (env.memory.read(0x5d85) << 8), 0x5db1);
  assert.equal(env.memory.read(0x5db0), 0);
  assert.equal(env.memory.read(0x5db1), backing.read(0x5db1));
  env.memory.write(0x5d83, 0x33); assert.deepEqual(writes, [[0x5d83, 0x33]]);
  env.memory.select(0x04); assert.equal(env.memory.read(0x5d83), 0x22);
  assert.equal(backing.read(0x5d83), 0x11);
  assert.equal(readBasicDrawCommandByte(0x5d82), undefined);
  assert.throws(() => readBasicDrawCommandByte(-1), RangeError);
});
