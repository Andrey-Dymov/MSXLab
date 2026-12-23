import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

if (!process.env.MSX_BASIC_ROM_PATH) throw new Error('Missing MSX_BASIC_ROM_PATH');
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
// Expected entries are transcribed from the annotated BASIC assembly.
const commands = [
  ...[...'ABCDEFG'].map(c => [c.charCodeAt(0),0x763e]),
  [0xcd,0x759e],[0xd6,0x7586],[0xd3,0x75be],[0xce,0x7621],
  [0xcf,0x75ef],[0xd2,0x75fc],[0xd4,0x75e2],[0xcc,0x75c8],[0x58,0x5782],
];
for (const [i, [character,target]] of commands.entries()) {
  const address = 0x752e + i * 3;
  assert.equal(rom[address], character, `PLAY character ${i}`);
  assert.equal(rom.readUInt16LE(address+1), target, `PLAY target ${i}`);
}
assert.equal(rom[0x755e], 0, 'PLAY terminator');
assert.deepEqual(rom.subarray(0x755f,0x756e), Buffer.from([0x10,0x12,0x14,0x16,0,0,2,4,6,8,10,10,12,14,16]));
const periods=[0x0d5d,0x0c9c,0x0be7,0x0b3c,0x0a9b,0x0a02,0x0973,0x08eb,0x086b,0x07f2,0x0780,0x0714];
for (const [i, value] of periods.entries()) assert.equal(rom.readUInt16LE(0x756e+i*2), value, `note period ${i}`);
const masks=[0x03ff,0x003f,0x07ff,0x007f,0x07ff,0x03ff,0x003f,0x07ff,0x007f,0x07ff,0x03ff,0x1fff,0x1fff,0x007f,0x07ff,0x03ff,0x003f,0x07ff,0x007f,0x07ff];
for (const [i, value] of masks.entries()) assert.equal(rom.readUInt16LE(0x7ba3+i*2), value, `BASE mask ${i}`);
console.log('PAL PLAY commands, note indices, periods and BASE masks match the assembly');
