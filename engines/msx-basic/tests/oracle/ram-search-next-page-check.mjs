import assert from 'node:assert/strict';
import { probeBatch } from './batch-probe.mjs';
import { ramSearchNextPage } from '../../src/rom/ram-search-next-page.mjs';

const values = Array.from({ length: 256 }, (_, h) => h << 8);
const [run] = await probeBatch([{ address: 0x7d71, values, inputRegisters: true, initialFlags: [0, 0x55, 0xaa, 0xff] }]);
for (const result of run.cases) {
  const h = result.input >>> 8;
  assert.deepEqual(ramSearchNextPage(h, result.initialFlags), { hl: result.hl, f: result.f });
  assert.deepEqual([result.a, result.b, result.c, result.de, result.ix, result.iy, result.sp],
    [0, 0x12, 0x34, 0x0078, 0x9abc, 0xdef0, 0xf002]);
  assert.deepEqual(result.ramChanges, []);
}
console.log(`ROM $7d71: ${run.cases.length} H/F combinations matched registers and RAM`);
