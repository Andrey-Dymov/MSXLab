import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const path = process.env.MSX_BASIC_ROM_PATH;
if (!path) throw new Error('Set MSX_BASIC_ROM_PATH to the MSX1 PAL BIOS ROM');
const rom = await readFile(path);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
assert.deepEqual(rom.subarray(0x43b5, 0x43c4), Buffer.from('8ca9aaa8a7e1a18a939e898eda8d00', 'hex'));
assert.deepEqual(rom.subarray(0x555a, 0x556a), Buffer.from('Undefined line \0', 'ascii'));
// The annotated RENUM path loads the address immediately after reporting a
// missing line. This byte-pattern check does not exclude indirect references.
assert.deepEqual(rom.subarray(0x5543, 0x5546), Buffer.from([0x21, 0x5a, 0x55]));
const directLoads = [];
for (let i = 0; i < rom.length - 2; i++) if (rom[i] === 0x21 && rom[i+1] === 0x5a && rom[i+2] === 0x55) directLoads.push(i);
assert.deepEqual(directLoads, [0x5543]);
assert.deepEqual(rom.subarray(0x4b3a, 0x4b4d), Buffer.from('?Redo from start\r\n\0', 'ascii'));
assert.deepEqual(rom.subarray(0x4c2f, 0x4c40), Buffer.from('?Extra ignored\r\n\0', 'ascii'));
assert.deepEqual(rom.subarray(0x7ed8, 0x7f27), Buffer.from('MSX  system\0version 1.0\r\n\0MSX BASIC \0Copyright 1983 by Microsoft\r\n\0 Bytes free\0', 'ascii'));
assert.deepEqual(rom.subarray(0x7fde, 0x8000), Buffer.alloc(0x22));
const syntaxOperands = new Map([[0x4c60,0xef],[0x4c63,0x28],[0x4e43,0x28],[0x4e57,0x29],[0x4e8b,0x29],[0x4f0f,0x2c],[0x5013,0xef],[0x503d,0x2c],[0x5064,0x28],[0x50a0,0x2c],[0x50a6,0x2c],[0x50f2,0x29],[0x51a2,0xde],[0x5428,0x2c]]);
for (const [address, operand] of [[0x682b,0x28],[0x6831,0x2c],[0x6836,0x29],[0x68e5,0x29],[0x68ff,0x2c]]) syntaxOperands.set(address, operand);
for (const [address, operand] of [[0x6907,0x2c],[0x6911,0x29],[0x696f,0x28],[0x6996,0x2c],[0x69eb,0x2c],[0x69f0,0x29],[0x6ad1,0x41],[0x6ad3,0x50],[0x6ad5,0x50],[0x6ad7,0x81],[0x6ade,0xb3],[0x6ae5,0x41],[0x6ae7,0x53],[0x6b72,0x52],[0x6bb1,0x2c],[0x6bb3,0x41]]) syntaxOperands.set(address, operand);
for (const [address, operand] of [[0x6c89,0x24],[0x6c8b,0x28],[0x6cb5,0x29],[0x6d5f,0x2c],[0x6e97,0x2c],[0x6ea2,0x2c],[0x6eb0,0x2c],[0x6ed6,0x2c],[0x6ee2,0x2c]]) syntaxOperands.set(address, operand);
syntaxOperands.set(0x6fbf, 0x2c);
for (const [address, operand] of [[0x73c1,0x95],[0x73d4,0x2c],[0x7436,0x2c]]) syntaxOperands.set(address, operand);
for (const [address, operand] of [[0x777b,0x2c],[0x778c,0x2c],[0x77b2,0x45],[0x77b4,0x52],[0x77b6,0xff],[0x77b8,0x94]]) syntaxOperands.set(address, operand);
for (const [address, operand] of syntaxOperands) assert.deepEqual(rom.subarray(address-1,address+1),Buffer.from([0xcf,operand]));
assert.deepEqual(rom.subarray(0x46e6, 0x46e8), Buffer.from([0x1e,0x10]));
assert.equal(rom[0x4884], 0xef);
assert.equal(rom[0x4acb], 0x29);
assert.equal(rom[0x73e4], 0x20);
const targets = [0x5db1, 0x5db4, 0x5db9, 0x5dbc, 0x5dd8, 0x5dca, 0x5dc6, 0x5dd1, 0x5dc3, 0x5e4e, 0x5e46, 0x5e42, 0x5782, 0x5e87, 0x5e59];
const entries = [...'UDLRMEFGHABNXCS'].flatMap((character, i) => [character.charCodeAt(0) | ('MBNX'.includes(character) ? 0 : 0x80), targets[i] & 0xff, targets[i] >> 8]);
assert.deepEqual(rom.subarray(0x5d83, 0x5db1), Buffer.from([...entries, 0]));
console.log('PAL ROM token, message and DRAW tables match');
