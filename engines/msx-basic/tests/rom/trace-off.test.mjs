import assert from 'node:assert/strict';
import test from 'node:test';
import { traceOff } from '../../src/rom/trace-off.mjs';
import { Memory } from '../../src/core/memory.mjs';

test('$6439 clears TRCFLG and returns XOR A flags', () => {
  const memory = new Memory();
  memory.write(0xf7c4, 0xff);
  memory.write(0xf7c5, 0x37);
  assert.deepEqual(traceOff(memory), { a: 0, f: 0x44 });
  assert.equal(memory.read(0xf7c4), 0);
  assert.equal(memory.read(0xf7c5), 0x37);
});
