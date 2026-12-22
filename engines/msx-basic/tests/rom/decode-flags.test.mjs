import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { setDataFlag, setRemFlag } from '../../src/rom/decode-flags.mjs';

test('DATA and REM retain other decode flags and return XOR A flags', () => {
  for (const [fn, mask] of [[setDataFlag, 2], [setRemFlag, 4]]) {
    for (let input = 0; input < 256; input++) {
      const memory = new Memory();
      memory.write(0xf664, input);
      assert.deepEqual(fn(memory), { a: 0, f: 0x44 });
      assert.equal(memory.read(0xf664), input | mask);
    }
  }
});
