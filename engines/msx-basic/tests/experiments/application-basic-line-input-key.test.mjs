import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('LINE INPUT reads a complete line and preserves leading spaces and commas', () => {
  const out=runApplicationBasic('10 LINE INPUT A$\n20 PRINT "<";A$;">"',{readLine(){return ' A,B ';}});
  assert.match(out,/< A,B>/);
});
