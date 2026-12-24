import test from 'node:test';
import assert from 'node:assert/strict';
import { formatGeneral, strtod } from '../../src/experiments/application-basic/port6502/c-number.mjs';

test('matches C %.9g ties-to-even and exponent formatting', () => {
  assert.equal(formatGeneral(999999998.5), '999999998');
  assert.equal(formatGeneral(999999999.5), '1e+09');
  assert.equal(formatGeneral(0.00001), '1e-05');
  assert.equal(formatGeneral(0.0001), '0.0001');
  assert.equal(formatGeneral(100), '100');
  assert.equal(formatGeneral(-0), '0');
});
test('strtod reports the consumed numeric prefix', () => {
  assert.deepEqual(strtod('  -12e-2tail'), {value:-0.12,end:8});
  assert.deepEqual(strtod('not a number'), {value:0,end:0});
  assert.deepEqual(strtod('0x1.8p+3'), {value:12,end:8});
});
