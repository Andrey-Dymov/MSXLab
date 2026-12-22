import assert from 'node:assert/strict';
import test from 'node:test';
import { isUppercaseAscii, isUppercaseAsciiAt } from '../../src/rom/is-uppercase.mjs';

test('carry is clear exactly for uppercase ASCII letters', () => {
  for (let value = 0; value < 256; value++) {
    const result = isUppercaseAscii(value);
    assert.equal(result.a, value);
    assert.equal(result.f & 1, value >= 0x41 && value <= 0x5a ? 0 : 1, `byte ${value}`);
  }
});

test('memory entry reads the provided HL exactly once', () => {
  const reads = [];
  const memory = { read(address) { reads.push(address); return 0x41; } };
  assert.deepEqual(isUppercaseAsciiAt(memory, 0xc123), isUppercaseAscii(0x41));
  assert.deepEqual(reads, [0xc123]);
});

test('rejects invalid register values', () => {
  assert.throws(() => isUppercaseAscii(-1), RangeError);
  assert.throws(() => isUppercaseAscii(256), RangeError);
  assert.throws(() => isUppercaseAsciiAt({ read() {} }, 65536), RangeError);
});
