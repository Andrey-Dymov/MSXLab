import assert from 'node:assert/strict';
import test from 'node:test';
import { numericTokenCharacter } from '../../src/rom/numeric-token-character.mjs';

test('ROM $46E0 preserves A and sets carry at character 0', () => {
  assert.equal(numericTokenCharacter(0x2f).f & 1, 0);
  assert.equal(numericTokenCharacter(0x30).f & 1, 1);
  assert.equal(numericTokenCharacter(0x39).f & 1, 1);
  assert.equal(numericTokenCharacter(0x00).a, 0);
});

test('rejects invalid byte inputs', () => {
  assert.throws(() => numericTokenCharacter(-1), RangeError);
  assert.throws(() => numericTokenCharacter(256), RangeError);
});
