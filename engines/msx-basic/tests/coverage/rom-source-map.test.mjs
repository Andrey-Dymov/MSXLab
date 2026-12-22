import assert from 'node:assert/strict';
import test from 'node:test';
import { classifySource } from '../../scripts/rom-source-map.mjs';

const rom = new Uint8Array(0x20);
const decode = (_, address) => ({ size: address === 0x10 ? 2 : 1, text: address === 0x10 ? 'LD A,01' : 'RET' });

test('marks source instructions and data only when the next address agrees', () => {
  const source = 'C0010: LD A,1\n RET\nI0013: DEFB "HI",0\nJ0016: RET\nI0017: DEFB 1';
  const fixture = rom.slice();
  fixture.set([0x48, 0x49, 0], 0x13);
  const result = classifySource({ source, rom: fixture, decode, start: 0x10, end: 0x17 });
  assert.deepEqual(result.counts, { 'source-instruction': 4, 'source-directive': 3, unknown: 0 });
});

test('leaves the entire block unknown on mnemonic or anchor disagreement', () => {
  const source = 'C0010: LD A,1\n NOP\nI0013: DEFB 2\nI0015: DEFB 1';
  const result = classifySource({ source, rom, decode, start: 0x10, end: 0x15 });
  assert.deepEqual(result.counts, { 'source-instruction': 0, 'source-directive': 0, unknown: 5 });
  assert.match(result.issues[0].reason, /мнемоника/);
  assert.match(result.issues[1].reason, /расчётный конец/);
});

test('does not classify unresolved conditional assembler branches', () => {
  const source = 'IF TEST\nC0010: LD A,1\n RET\nENDIF\nI0013: DEFB 0\nI0014: RET';
  const result = classifySource({ source, rom, decode, start: 0x10, end: 0x14 });
  assert.deepEqual(result.counts, { 'source-instruction': 0, 'source-directive': 1, unknown: 3 });
});

test('marks overlapping accepted blocks as unknown', () => {
  const source = 'C0010: LD A,1\n RET\nI0013: DEFB 1\nC0010: LD A,1\n RET\nI0013: DEFB 1\nI0014: RET';
  const fixture = rom.slice();
  fixture[0x13] = 1;
  const result = classifySource({ source, rom: fixture, decode, start: 0x10, end: 0x14 });
  assert.deepEqual(result.counts, { 'source-instruction': 0, 'source-directive': 1, unknown: 3 });
  assert.equal(result.spans[0].reason, 'пересекающиеся блоки');
});

test('accepts DB and DW data directive aliases', () => {
  const source = 'I0010: DB 1,2\nI0012: DW 0\nI0014: RET';
  const fixture = rom.slice();
  fixture.set([1, 2, 0, 0], 0x10);
  const result = classifySource({ source, rom: fixture, decode, start: 0x10, end: 0x14 });
  assert.deepEqual(result.counts, { 'source-instruction': 0, 'source-directive': 4, unknown: 0 });
});

test('marks mismatched and unresolved data values unknown', () => {
  const source = 'I0010: DB 1\nI0011: DB UNKNOWN\nI0012: DB 0\nI0013: RET';
  const result = classifySource({ source, rom, decode, start: 0x10, end: 0x13 });
  assert.deepEqual(result.counts, { 'source-instruction': 0, 'source-directive': 1, unknown: 2 });
});

test('checks decimal source operands against hexadecimal decoded operands', () => {
  const source = 'C0010: CP 16\nJ0011: RET\nJ0012: RET';
  const decodeFixture = (_, address) => ({ size: 1, text: address === 0x10 ? 'CP 10' : 'RET' });
  const result = classifySource({ source, rom, decode: decodeFixture, start: 0x10, end: 0x12 });
  assert.deepEqual(result.counts, { 'source-instruction': 2, 'source-directive': 0, unknown: 0 });
  const mismatch = classifySource({ source: source.replace('CP 16', 'CP 10'), rom, decode: decodeFixture, start: 0x10, end: 0x12 });
  assert.deepEqual(mismatch.counts, { 'source-instruction': 1, 'source-directive': 0, unknown: 1 });
});

test('keeps unresolved symbols and ambiguous register-shaped hex values unknown', () => {
  const source = 'C0010: LD A,UNKNOWN\nJ0012: CP 175\nJ0013: RET';
  const decodeFixture = (_, address) => ({ size: address === 0x10 ? 2 : 1, text: address === 0x10 ? 'LD A,01' : 'CP AF' });
  const result = classifySource({ source, rom, decode: decodeFixture, start: 0x10, end: 0x13 });
  assert.deepEqual(result.counts, { 'source-instruction': 0, 'source-directive': 0, unknown: 3 });
});
