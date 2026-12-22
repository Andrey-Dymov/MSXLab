import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { writeTtyPosition } from '../../src/rom/tty-position.mjs';

test('$7343 stores the cursor position without changing A or F', () => {
  const memory = new Memory();
  assert.deepEqual(writeTtyPosition(memory, 0x7f, 0xa5), { a: 0x7f, f: 0xa5 });
  assert.equal(memory.read(0xf661), 0x7f);
});
