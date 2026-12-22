import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { setDrawBlank, setDrawNoUpdate } from '../../src/rom/draw-flags.mjs';

test('DRAW B and N set their own bit while retaining the other bits', () => {
  for (const [fn, mask] of [[setDrawBlank, 0x80], [setDrawNoUpdate, 0x40]]) {
    for (let input = 0; input < 256; input++) {
      const memory = new Memory();
      memory.write(0xfcbb, input);
      const result = fn(memory);
      assert.equal(memory.read(0xfcbb), input | mask);
      assert.equal(result.a, input | mask);
      assert.equal(result.hl, 0xfcbb);
    }
  }
});
