import assert from 'node:assert/strict';
import { probeBatch } from './batch-probe.mjs';
import { Memory } from '../../src/core/memory.mjs';
import { clearTrapVariables } from '../../src/rom/clear-trap-variables.mjs';

const [probe] = await probeBatch([{ address: 0x636e, values: [0, 1, 0x55, 0xaa, 0xff], initialFlags: [0, 0x55, 0xaa, 0xff], maxCycles: 10000 }]);
for (const sample of probe.cases) {
  const memory = new Memory();
  for (const change of sample.ramChanges) memory.write(change.address, change.before);
  const result = clearTrapVariables(memory);
  assert.deepEqual(result, { a: sample.a, b: sample.b, hl: sample.hl, f: sample.f });
  assert.deepEqual([sample.c, sample.de, sample.ix, sample.iy, sample.sp], [0x34, 0x5678, 0x9abc, 0xdef0, 0xf002]);
  for (const change of sample.ramChanges) assert.equal(memory.read(change.address), change.after);
  for (let address = 0xc000; address <= 0xffff; address++) {
    const before = sample.ramChanges.find(change => change.address === address)?.before ?? 0;
    if (memory.read(address) !== before) assert.ok(sample.ramChanges.some(change => change.address === address));
  }
}
console.log(`ROM $636e: ${probe.cases.length} cases matched, registers and RAM changes`);
