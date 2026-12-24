import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('ASCII source accepts tabs as whitespace outside strings', () => {
  const output = runApplicationBasic('10\tA=12\n20\t\tVPOKE 100,A\n30 PRINT VPEEK(100)');
  assert.match(output, /12/);
});
