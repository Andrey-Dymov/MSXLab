import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const path = process.env.MSX_BASIC_ROM_PATH;
if (!path) throw new Error('Set MSX_BASIC_ROM_PATH to the MSX1 PAL BIOS ROM');
const rom = await readFile(path);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
assert.deepEqual(rom.subarray(0x43b5, 0x43c4), Buffer.from('8ca9aaa8a7e1a18a939e898eda8d00', 'hex'));
assert.deepEqual(rom.subarray(0x555a, 0x556a), Buffer.from('Undefined line \0', 'ascii'));
assert.deepEqual(rom.subarray(0x4b3a, 0x4b4d), Buffer.from('?Redo from start\r\n\0', 'ascii'));
assert.deepEqual(rom.subarray(0x4c2f, 0x4c40), Buffer.from('?Extra ignored\r\n\0', 'ascii'));
assert.deepEqual(rom.subarray(0x7ed8, 0x7f27), Buffer.from('MSX  system\0version 1.0\r\n\0MSX BASIC \0Copyright 1983 by Microsoft\r\n\0 Bytes free\0', 'ascii'));
assert.deepEqual(rom.subarray(0x7fde, 0x8000), Buffer.alloc(0x22));
const targets = [0x5db1, 0x5db4, 0x5db9, 0x5dbc, 0x5dd8, 0x5dca, 0x5dc6, 0x5dd1, 0x5dc3, 0x5e4e, 0x5e46, 0x5e42, 0x5782, 0x5e87, 0x5e59];
const entries = [...'UDLRMEFGHABNXCS'].flatMap((character, i) => [character.charCodeAt(0) | ('MBNX'.includes(character) ? 0 : 0x80), targets[i] & 0xff, targets[i] >> 8]);
assert.deepEqual(rom.subarray(0x5d83, 0x5db1), Buffer.from([...entries, 0]));
console.log('PAL ROM token, message and DRAW tables match');
