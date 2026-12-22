import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { saveNumericTokenLiteral } from '../../src/rom/numeric-token-literal.mjs';

test('saves text pointer and literal, then restores token and return address', () => {
  const m = new Memory(); m.write(0xf000, 0xff); m.write(0xf001, 0x80); m.write(0xf002, 0x34); m.write(0xf003, 0x12);
  const s = saveNumericTokenLiteral(m, { a: 42, f: 255, hl: 0xe123, sp: 0xf000 }, { saveTextPointer: true });
  assert.deepEqual(s, { a: 0x80, f: 0x80, hl: 0x46e6, sp: 0xf004, pc: 0x1234 });
  assert.deepEqual([m.read(0xf666), m.read(0xf667), m.read(0xf669), m.read(0xf66a), m.read(0xf66b)], [0x23, 0xe1, 2, 42, 0]);
});
test('direct entry keeps H and reads stack after overlapping writes', () => {
  const m = new Memory(); m.write(0xf66c, 0x78); m.write(0xf66d, 0x56);
  const s = saveNumericTokenLiteral(m, { a: 0x33, f: 0, hl: 0x9876, sp: 0xf66a });
  assert.deepEqual([s.a, s.pc, s.sp, m.read(0xf66a), m.read(0xf66b)], [0x98, 0x5678, 0xf66e, 0x33, 0x98]);
});
