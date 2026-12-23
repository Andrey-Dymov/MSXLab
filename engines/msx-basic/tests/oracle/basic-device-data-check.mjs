import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

if (!process.env.MSX_BASIC_ROM_PATH) throw new Error('Missing MSX_BASIC_ROM_PATH');
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
// Expected contents are transcribed from the annotated BASIC assembly, not from ROM bytes.
const names = Buffer.from([0x43,0x41,0x53,0xff,0x4c,0x50,0x54,0xfe,0x43,0x52,0x54,0xfd,0x47,0x52,0x50,0xfc,0]);
assert.deepEqual(rom.subarray(0x6f76, 0x6f87), names, 'device names and codes');
const tables = [
  [0x6f87, [0x71c7,0x72a6,0x71a2,0x7182]],
  [0x7182, [0x71b6,0x71c2,0x6e86,0x7196,0x475a,0x475a,0x475a,0x475a,0x475a,0x475a]],
  [0x71a2, [0x71b6,0x71c2,0x6e86,0x71c3,0x475a,0x475a,0x475a,0x475a,0x475a,0x475a]],
  [0x71c7, [0x71db,0x7205,0x6e86,0x722a,0x723f,0x475a,0x475a,0x726d,0x475a,0x727c]],
  [0x72a6, [0x71b6,0x71c2,0x6e86,0x72ba,0x475a,0x475a,0x475a,0x475a,0x475a,0x475a]],
];
for (const [start, targets] of tables) for (const [index, target] of targets.entries()) {
  const address = start + index * 2;
  assert.equal(rom.readUInt16LE(address), target, `table $${start.toString(16)} entry ${index}`);
}
console.log('PAL device names, dispatch table and 40 device targets match the assembly');
