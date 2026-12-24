import test from 'node:test';
import assert from 'node:assert/strict';
import { runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';

test('SCREEN 0 accepts WIDTH 40 and 80 and SCREEN 1 uses 32 columns', () => {
  const widths=[];
  const output=runApplicationBasic('10 SCREEN 0:WIDTH 80:PRINT STRING$(80,65):WIDTH 40:SCREEN 1:SCREEN 0:END', {setTextWidth(width){widths.push(width);}});
  assert.doesNotMatch(output, /ERROR/);
  assert.deepEqual(widths, [40,40,80,40,32,40]);
  // SCREEN clears previous output; verify the 80-column line separately.
  assert.match(runApplicationBasic('10 SCREEN 0:WIDTH 80:PRINT STRING$(80,65):END'), /A{80}/);
});
