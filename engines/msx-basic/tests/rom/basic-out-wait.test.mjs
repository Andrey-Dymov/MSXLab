import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicOutWait, waitPortSatisfied } from '../../src/rom/basic-out-wait.mjs';

test('WAIT applies XOR and AND masks', () => {
  assert.equal(waitPortSatisfied(0xa5, 0x05, 0xf0), true);
  assert.equal(waitPortSatisfied(0xa5, 0xa5, 0xff), false);
});
test('OUT and WAIT yield at port access without a supplied device', () => {
  const memory = new Memory();
  for (const pc of [0x4019, 0x4032]) {
    const state = {pc, a: 3, f: 0, bc: 0x1234, de: 0x0102, hl: 0, sp: 0xf000};
    assert.deepEqual(stepBasicOutWait(memory, state), state);
  }
});
