import assert from 'node:assert/strict';
import { probeBatch } from './batch-probe.mjs';
import { Memory } from '../../src/core/memory.mjs';
import { readChannelByte } from '../../src/rom/channel-byte.mjs';

const values = Array.from({ length: 256 }, (_, value) => value);
const [run] = await probeBatch([{ address: 0x6d79, values, initialFlags: [0, 0x55, 0xaa, 0xff] }]);
for (const result of run.cases) {
  const memory = new Memory();
  memory.write(0xe100, result.input);
  assert.deepEqual(readChannelByte(memory, 0xe100, result.initialFlags),
    { a: result.a, f: result.f, hl: result.hl });
  assert.deepEqual([result.b, result.c, result.de, result.ix, result.iy, result.sp],
    [0x12, 0x34, 0x5678, 0x9abc, 0xdef0, 0xf002]);
  assert.deepEqual(result.ramChanges, []);
}
console.log(`ROM $6d79: ${run.cases.length} byte/flag cases matched registers and RAM`);
