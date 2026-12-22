import assert from 'node:assert/strict';
import { probeRoutine } from './rom-probe.mjs';
import { numericTokenCharacter } from '../../src/rom/numeric-token-character.mjs';

const values = Array.from({ length: 256 }, (_, value) => value);
const results = await probeRoutine({ address: 0x46e0, values, initialFlags: [0, 0x55, 0xaa, 0xff] });
for (const result of results) {
  assert.deepEqual(numericTokenCharacter(result.input), { a: result.a, f: result.f }, `input ${result.input}, F ${result.initialFlags}`);
  assert.deepEqual([result.b, result.c, result.de, result.hl, result.ix, result.iy, result.sp],
    [0x12, 0x34, 0x5678, 0xe100, 0x9abc, 0xdef0, 0xf002]);
  assert.deepEqual(result.ramChanges, []);
}
console.log(`ROM $46e0: ${results.length} A/F inputs matched registers and RAM`);
