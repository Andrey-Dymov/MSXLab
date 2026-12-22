import assert from 'node:assert/strict';
import { probeBatch } from './batch-probe.mjs';
import { normalizeEmptyDeviceName } from '../../src/rom/empty-device-name.mjs';

const values = Array.from({ length: 256 }, (_, a) => a);
const [run] = await probeBatch([{ address: 0x7fb7, values, initialFlags: [0, 0x55, 0xaa, 0xff] }]);
for (const result of run.cases) {
  assert.deepEqual(normalizeEmptyDeviceName(result.input, 0x12),
    { a: result.a, b: result.b, de: result.de, f: result.f });
  assert.deepEqual([result.c, result.hl, result.ix, result.iy, result.sp],
    [0x34, 0xe100, 0x9abc, 0xdef0, 0xf002]);
  assert.deepEqual(result.ramChanges, []);
}
console.log(`ROM $7fb7: ${run.cases.length} A/F combinations matched registers and RAM`);
