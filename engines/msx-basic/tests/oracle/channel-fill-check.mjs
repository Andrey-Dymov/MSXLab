import assert from 'node:assert/strict';
import { probeBatch } from './batch-probe.mjs';
import { Memory } from '../../src/core/memory.mjs';
import { fillChannel } from '../../src/rom/channel-fill.mjs';

const values = [0, 1, 0x55, 0x80, 0xff];
const runs = await probeBatch([0x6cf5, 0x6cf6].map(address => ({ address, values, initialFlags: [0, 0x55, 0xaa, 0xff] })));
for (const run of runs) {
  for (const result of run.cases) {
    const memory = new Memory();
    const actual = fillChannel(memory, { a: result.input, b: 0x12, hl: 0xe100, f: result.initialFlags }, run.address === 0x6cf5);
    assert.deepEqual(actual, { a: result.a, b: result.b, hl: result.hl, f: result.f });
    assert.deepEqual([result.c, result.de, result.ix, result.iy, result.sp], [0x34, 0x5678, 0x9abc, 0xdef0, 0xf002]);
    for (const change of result.ramChanges) {
      assert.ok(change.address >= 0xe100 && change.address < 0xe112);
      assert.equal(change.after, actual.a);
    }
  }
  console.log(`ROM $${run.address.toString(16)}: ${run.cases.length} cases matched, B=$12`);
}
