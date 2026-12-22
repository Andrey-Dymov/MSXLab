import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { clearTrapVariables } from '../../src/rom/clear-trap-variables.mjs';

test('clears only the BASIC trap records, key flags and event counter', () => {
  const memory = new Memory();
  memory.buffer(0, 0x10000).fill(0xa5);
  assert.deepEqual(clearTrapVariables(memory), { a: 0, b: 0, hl: 0xfbd8, f: 0x44 });
  for (let address = 0; address < 0x10000; address++) {
    const cleared = (address >= 0xfc4c && address < 0xfc4c + 78) || (address >= 0xfbce && address <= 0xfbd8);
    assert.equal(memory.read(address), cleared ? 0 : 0xa5, `address $${address.toString(16)}`);
  }
});
