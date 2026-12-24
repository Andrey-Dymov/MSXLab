import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('POS accepts a string dummy argument', () => {
  assert.match(runApplicationBasic('10 PRINT POS("A")'), /0/);
  assert.match(runApplicationBasic('10 PRINT POS()'), /SN ERROR/);
});
