import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('SCREEN updates SCRMOD for modes 0, 1 and 2', () => {
  const out=runApplicationBasic('10 SCREEN 0:A=PEEK(&HFCAF)\n20 SCREEN 1:B=PEEK(&HFCAF)\n30 SCREEN 2:C=PEEK(&HFCAF)\n40 SCREEN 0:PRINT A;B;C');
  assert.match(out,/0\s+1\s+2/);
});
