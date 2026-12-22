import assert from 'node:assert/strict';
import { probeRoutine } from './rom-probe.mjs';
import { valueTypeTail } from '../../src/rom/value-type.mjs';

const values = Array.from({ length: 256 }, (_, value) => value);
const results = await probeRoutine({ address: 0x55a3, values, initialFlags: [0, 0x55, 0xaa, 0xff] });
for (const result of results) {
  assert.deepEqual(valueTypeTail(result.input), { a: result.a, f: result.f });
  assert.equal(result.sp, 0xf002);
  assert.deepEqual([result.b, result.c, result.de, result.hl, result.ix, result.iy], [0x12, 0x34, 0x5678, 0xe100, 0x9abc, 0xdef0]);
  assert.deepEqual(result.ramChanges, []);
}
console.log(`ROM $55A3: ${results.length} inputs matched A/F and preserved registers and RAM`);
