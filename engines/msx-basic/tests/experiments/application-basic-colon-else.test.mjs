import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('colon before ELSE skips the alternate branch for a true condition',()=>{
  assert.match(runApplicationBasic('10 IF 1 THEN S=0 :ELSE S=2\n20 PRINT S'),/0/);
});
test('colon before ELSE executes the alternate branch for a false condition',()=>{
  assert.match(runApplicationBasic('10 IF 0 THEN S=0 :ELSE S=2\n20 PRINT S'),/2/);
});
