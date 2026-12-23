import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { installBasicRenumMessage } from '../../src/rom/basic-renum-message-data.mjs';

test('installs only the zero-terminated RENUM message at $555A', () => {
  const memory = new Memory();
  memory.write(0x5559, 0x55); memory.write(0x556a, 0xaa);
  installBasicRenumMessage(memory);
  assert.deepEqual([...memory.buffer(0x555a, 16)], [...Buffer.from('Undefined line \0', 'ascii')]);
  assert.equal(memory.read(0x5559), 0x55); assert.equal(memory.read(0x556a), 0xaa);
  assert.throws(() => installBasicRenumMessage({}), TypeError);
});
