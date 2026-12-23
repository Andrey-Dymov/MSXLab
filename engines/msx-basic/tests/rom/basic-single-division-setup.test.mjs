import test from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { prepareBasicSingleBinary } from '../../src/rom/basic-single-binary-setup.mjs';

test('division setup swaps DAC and ARG before the decimal division entry', () => {
  const memory = new Memory();
  memory.write(0xf7f6, 0xcd); memory.write(0xf7f7, 0xab);
  memory.write(0xf7f8, 0x01); memory.write(0xf7f9, 0xef);
  const result = prepareBasicSingleBinary(memory, { pc: 0x3267, sp: 0xf000, hl: 0x3333, bc: 0x1234, de: 0x5678, a: 0x55, f: 0xa5 });
  assert.deepEqual(result, { pc: 0x289f, sp: 0xf000, hl: 0, bc: 0xabcd, de: 0x1234, a: 8, f: 0xa5 });
  assert.deepEqual([...memory.buffer(0xf7f6, 4)], [0x34, 0x12, 0x78, 0x56]);
  assert.deepEqual([...memory.buffer(0xf847, 4)], [0xcd, 0xab, 0x01, 0xef]);
});
