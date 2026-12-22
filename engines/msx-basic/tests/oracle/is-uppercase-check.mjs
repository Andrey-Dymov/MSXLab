import assert from 'node:assert/strict';
import { probeRoutine } from './rom-probe.mjs';
import { isUppercaseAscii, isUppercaseAsciiAt } from '../../src/rom/is-uppercase.mjs';

const values = Array.from({ length: 256 }, (_, value) => value);
for (const [address, memoryInput] of [[0x64a8, false], [0x64a7, true]]) {
  const results = await probeRoutine({ address, values, memoryInput, initialFlags: [0, 0x55, 0xaa, 0xff] });
  for (const result of results) {
    const actual = memoryInput
      ? isUppercaseAsciiAt({ read: () => result.input }, 0xe100)
      : isUppercaseAscii(result.input);
    assert.deepEqual(actual, { a: result.a, f: result.f }, `ROM $${address.toString(16)}, input $${result.input.toString(16)}`);
    assert.equal(result.sp, 0xf002, `return stack for input ${result.input}`);
    assert.deepEqual({ b: result.b, c: result.c, de: result.de, hl: result.hl, ix: result.ix, iy: result.iy },
      { b: 0x12, c: 0x34, de: 0x5678, hl: 0xe100, ix: 0x9abc, iy: 0xdef0 },
      `register preservation for input ${result.input}, flags ${result.initialFlags}`);
    assert.deepEqual(result.ramChanges, [], `RAM preservation for input ${result.input}, flags ${result.initialFlags}`);
  }
  console.log(`ROM $${address.toString(16)}: 256 inputs × 4 flags matched A and F, preserved registers and 16 KiB RAM`);
}
