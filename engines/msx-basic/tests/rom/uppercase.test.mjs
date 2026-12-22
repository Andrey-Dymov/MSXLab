import assert from 'node:assert/strict';
import test from 'node:test';
import { uppercaseAscii, uppercaseAsciiAt } from '../../src/rom/uppercase.mjs';

test('ASCII case conversion and Z80 flags at the boundaries', () => {
  assert.deepEqual(uppercaseAscii(0x60), { a: 0x60, f: 0xb3 });
  assert.deepEqual(uppercaseAscii(0x61), { a: 0x41, f: 0x14 });
  assert.deepEqual(uppercaseAscii(0x7a), { a: 0x5a, f: 0x1c });
  assert.deepEqual(uppercaseAscii(0x7b), { a: 0x7b, f: 0x6a });
});

test('$4EA9 reads HL without changing it or memory', () => {
  const reads = [];
  const memory = { read(address) { reads.push(address); return 0x62; } };
  assert.deepEqual(uppercaseAsciiAt(memory, 0xc123), uppercaseAscii(0x62));
  assert.deepEqual(reads, [0xc123]);
});

test('rejects invalid register values', () => {
  assert.throws(() => uppercaseAscii(-1), RangeError);
  assert.throws(() => uppercaseAscii(256), RangeError);
  assert.throws(() => uppercaseAsciiAt({ read() {} }, 65536), RangeError);
});
