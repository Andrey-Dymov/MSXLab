import assert from 'node:assert/strict';
import { probeRoutine } from './rom-probe.mjs';
import { isUppercaseAscii, isUppercaseAsciiAt } from '../../src/rom/is-uppercase.mjs';

const values = Array.from({ length: 256 }, (_, value) => value);
for (const [address, memoryInput] of [[0x64a8, false], [0x64a7, true]]) {
  const results = await probeRoutine({ address, values, memoryInput });
  for (const result of results) {
    const actual = memoryInput
      ? isUppercaseAsciiAt({ read: () => result.input }, 0xe100)
      : isUppercaseAscii(result.input);
    assert.deepEqual(actual, { a: result.a, f: result.f }, `ROM $${address.toString(16)}, input $${result.input.toString(16)}`);
    assert.equal(result.sp, 0xf002, `return stack for input ${result.input}`);
  }
  console.log(`ROM $${address.toString(16)}: 256 inputs matched A and F`);
}
