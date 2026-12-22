import assert from 'node:assert/strict';
import test from 'node:test';
import { Memory } from '../../src/core/memory.mjs';
import { channelPosition } from '../../src/rom/channel-position.mjs';

test('$6CFB reads little-endian PTRFIL and computes channel position', () => {
  const memory = new Memory();
  memory.write(0xf864, 0xfd);
  memory.write(0xf865, 0xff);
  assert.deepEqual(channelPosition(memory, 0xc4), { hl: 6, de: 9, f: 0xd5 });
});
