import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('INKEY$ polls one character without waiting and returns empty afterwards', () => {
  const keys=['A',66,-1];
  assert.equal(runApplicationBasic('10 PRINT "<";INKEY$;INKEY$;INKEY$;">"',{readChar:()=>keys.shift()}),'<AB>\n');
});
test('INKEY$ can be assigned and used in a condition', () => {
  const keys=[-1,65];
  assert.equal(runApplicationBasic('10 A$=INKEY$:IF A$="" THEN A$=INKEY$\n20 PRINT A$',{readChar:()=>keys.shift()}),'A\n');
});
