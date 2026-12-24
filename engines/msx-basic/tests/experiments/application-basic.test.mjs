import test from 'node:test';
import assert from 'node:assert/strict';
import { runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';

test('runs a direct statement and a numbered program', () => {
  assert.equal(runApplicationBasic('PRINT 1+1'), ' 2 \n');
  assert.equal(runApplicationBasic('20 END\n10 PRINT 1+1'), ' 2 \n');
  assert.equal(runApplicationBasic('10 PRINT "HELLO"\n20 END'), 'HELLO\n');
});
test('executes loops and reports syntax errors without evaluating JavaScript', () => {
  assert.equal(runApplicationBasic('10 FOR I=1 TO 3\n20 PRINT I\n30 NEXT I\n40 END'), ' 1 \n 2 \n 3 \n');
  assert.match(runApplicationBasic('PRINT 1+'), /\?SN ERROR/);
});
