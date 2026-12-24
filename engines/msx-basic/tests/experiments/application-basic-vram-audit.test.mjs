import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('VPOKE and VPEEK access the edges of MSX1 VRAM', () => {
  assert.match(runApplicationBasic('10 SCREEN 2:VPOKE 0,123:PRINT VPEEK(0):END'), /123/);
  assert.match(runApplicationBasic('10 SCREEN 2:VPOKE 16383,45:PRINT VPEEK(16383):END'), /45/);
});

test('VPOKE reports illegal values beyond the documented address and byte range', () => {
  for (const statement of ['VPOKE -1,1', 'VPOKE 16384,1', 'VPOKE 65535,1', 'VPOKE 65536,1', 'VPOKE -32769,1', 'VPOKE 1,256', 'VPOKE 1,-1'])
    assert.match(runApplicationBasic(`10 ${statement}:END`), /ERROR|Overflow/i);
});
