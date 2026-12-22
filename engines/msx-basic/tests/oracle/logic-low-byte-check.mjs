import assert from 'node:assert/strict';
import { probeBatch } from './batch-probe.mjs';
import { orWord, andWord, xorWord } from '../../src/rom/logic-word.mjs';
import { implicationWord } from '../../src/rom/implication-word.mjs';

const values = [];
for (let l = 0; l < 256; l++) {
  for (const e of [0, 1, 0x0f, 0x55, 0x80, 0xaa, 0xfe, 0xff]) {
    values.push((l << 8) | e);
  }
}
const operations = [[0x4f91, orWord], [0x4f9b, andWord], [0x4fa5, xorWord], [0x4fb7, implicationWord]];
const runs = await probeBatch(operations.map(([address]) => ({ address, values, lowByteInput: true })));
for (const [index, run] of runs.entries()) {
  const [address, operation] = operations[index];
  for (const result of run.cases) {
    const l = result.input >>> 8;
    const e = result.input & 0xff;
    assert.deepEqual(operation(0x35, l, 0xa6, e), { a: result.a, l: result.hl & 0xff, f: result.f }, `ROM $${address.toString(16)}, L=${l}, E=${e}`);
    assert.deepEqual(result.ramChanges, []);
  }
  console.log(`ROM $${address.toString(16)}: ${run.cases.length} L/E combinations matched`);
}
