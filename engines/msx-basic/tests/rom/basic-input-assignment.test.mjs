import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inputStringDelimiters } from '../../src/rom/basic-input-assignment.mjs';

test('INPUT and READ select their original string delimiters', () => {
  assert.deepEqual(inputStringDelimiters(0x22, false), { first: 0x22, second: 0x22, rewind: false });
  assert.deepEqual(inputStringDelimiters(0x22, true), { first: 0x22, second: 0x22, rewind: false });
  assert.deepEqual(inputStringDelimiters(0x41, false), { first: 0, second: 0x2c, rewind: true });
  assert.deepEqual(inputStringDelimiters(0x41, true), { first: 0x3a, second: 0x2c, rewind: true });
});
