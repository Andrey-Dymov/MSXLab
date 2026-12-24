import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('TAB does not move backwards or advance to a new line in MSX mode', () => {
  assert.equal(runApplicationBasic('10 PRINT "A";TAB(0);"B"'), 'AB\n');
  assert.equal(runApplicationBasic('10 PRINT "A";TAB(1);"B"'), 'AB\n');
  assert.equal(runApplicationBasic('10 PRINT "A";TAB(5);"B"'), 'A    B\n');
});
