import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('COLOR updates foreground, background and border system variables', () => {
  const out=runApplicationBasic('10 COLOR 2,3,4:PRINT PEEK(&HF3E9);PEEK(&HF3EA);PEEK(&HF3EB)\n20 COLOR ,6,7:PRINT PEEK(&HF3E9);PEEK(&HF3EA);PEEK(&HF3EB)');
  assert.match(out,/2\s+3\s+4/);assert.match(out,/2\s+6\s+7/);
});
