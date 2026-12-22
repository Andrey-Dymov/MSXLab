import assert from 'node:assert/strict';
import { probeRoutine } from './rom-probe.mjs';
import { probeBatch } from './batch-probe.mjs';

const cases = [
  { address: 0x4eaa, values: [0x40, 0x61, 0x7a, 0x80], initialFlags: [0, 0xff] },
  { address: 0x4f91, values: [0, 0x80ff, 0x5501], initialFlags: [0, 0xff], inputRegisters: true },
  { address: 0x6438, values: [1], initialFlags: [0] },
  { address: 0x6439, values: [1], initialFlags: [0] },
  { address: 0x4eaa, values: [0x7a], initialFlags: [0] },
];
const batches = await probeBatch(cases);
for (let index = 0; index < cases.length; index++) {
  const expected = await probeRoutine(cases[index]);
  assert.equal(batches[index].address, cases[index].address);
  assert.deepEqual(batches[index].cases, expected);
}
assert.ok(batches[2].cases[0].ramChanges.some(value => value.address === 0xf7c4));
assert.deepEqual(batches[4].cases[0], batches[0].cases.find(value => value.input === 0x7a && value.initialFlags === 0));
console.log(`WebMSX batch matches ${cases.length} individually started reference procedures`);
