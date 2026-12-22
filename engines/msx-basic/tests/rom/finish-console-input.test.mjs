import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { finishConsoleInput } from '../../src/rom/finish-console-input.mjs';

test('$7391 terminates the current input and returns BUFMIN', () => {
  const memory = new Memory();
  memory.write(0xe100, 0x44);
  assert.deepEqual(finishConsoleInput(memory, 0xe100), { a: 0, f: 0x44, hl: 0xf55d });
  assert.equal(memory.read(0xe100), 0);
});

test('$7391 validates the current pointer', () => {
  assert.throws(() => finishConsoleInput(new Memory(), 0x10000), RangeError);
});
