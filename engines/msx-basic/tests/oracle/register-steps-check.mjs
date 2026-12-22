import assert from 'node:assert/strict';
import { probeBatch } from './batch-probe.mjs';
import { incrementHl, decrementHl, decrementA } from '../../src/rom/register-steps.mjs';

const values = Array.from({ length: 256 }, (_, value) => (value << 8) | value);
const flags = [0, 0x55, 0xaa, 0xff];
const probes = [
  { address: 0x2ee6, values, initialFlags: flags, inputRegisters: true },
  { address: 0x2ee6, values, initialFlags: flags, lowByteInput: true },
  { address: 0x3295, values, initialFlags: flags, inputRegisters: true },
  { address: 0x3295, values, initialFlags: flags, lowByteInput: true },
  { address: 0x3293, values, initialFlags: flags },
];

const results = await probeBatch(probes);
for (let index = 0; index < results.length; index++) {
  const { address, cases } = results[index];
  const probe = probes[index];
  for (const result of cases) {
    const inputA = result.input & 0xff;
    const inputHl = probe.lowByteInput ? 0x3500 | (result.input >>> 8)
      : probe.inputRegisters ? (result.input & 0xff00) | 0x10 : 0xe100;
    const expectedDe = probe.lowByteInput ? 0xa600 | inputA
      : probe.inputRegisters ? (inputA << 8) | 0x78 : 0x5678;
    const actual = address === 0x3293
      ? decrementA(inputA, result.initialFlags)
      : (address === 0x2ee6 ? incrementHl : decrementHl)(inputHl, result.initialFlags);
    assert.equal(result.a, actual.a ?? inputA);
    assert.equal(result.hl, actual.hl ?? inputHl);
    assert.equal(result.f, actual.f);
    assert.deepEqual([result.b, result.c, result.de, result.ix, result.iy, result.sp],
      [0x12, 0x34, expectedDe, 0x9abc, 0xdef0, 0xf002]);
    assert.deepEqual(result.ramChanges, []);
  }
  console.log(`ROM $${address.toString(16)}: ${cases.length} inputs, A/F/HL, registers and RAM matched`);
}
