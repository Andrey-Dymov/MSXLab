import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('CSRLIN follows LOCATE and line output', () => {
  const out=runApplicationBasic('10 LOCATE 0,10:PRINT CSRLIN\n20 LOCATE 0,15:PRINT CSRLIN');
  assert.match(out,/10\s+15/);
});
