import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { traceOn } from '../../src/rom/trace-on.mjs';

test('TRON sets the trace flag and preserves processor flags', () => {
  for (const flags of [0, 0x55, 0xaa, 0xff]) {
    const memory = new Memory();
    assert.deepEqual(traceOn(memory, flags), { a: 0xaf, f: flags });
    assert.equal(memory.read(0xf7c4), 0xaf);
  }
});

test('TRON rejects invalid flags', () => {
  assert.throws(() => traceOn(new Memory(), 256), RangeError);
});
