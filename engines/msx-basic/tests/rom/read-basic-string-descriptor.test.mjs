import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { readBasicStringDescriptor, readStringDescriptor } from '../../src/rom/read-string-descriptor.mjs';

test('descriptor exposes length and address with 16-bit wrapping', () => {
  const memory = new Memory();
  memory.write(0xffff, 7); memory.write(0, 0x34); memory.write(1, 0x12);
  assert.deepEqual(readBasicStringDescriptor(memory, 0xffff), {length:7,address:0x1234,nextAddress:2});
});
test('ROM adapter preserves caller-visible registers and returns through stack', () => {
  const memory = new Memory();
  memory.write(0xe000, 3); memory.write(0xe001, 0x34); memory.write(0xe002, 0x12);
  memory.write(0xf000, 0x78); memory.write(0xf001, 0x56);
  assert.deepEqual(readStringDescriptor(memory,{hl:0xe000,de:0xabcd,bc:0,sp:0xf000,a:0x42,f:0xa5}),
    {hl:0xe003,de:0x03cd,bc:0x1234,sp:0xf002,pc:0x5678,a:0x42,f:0xa5});
});
