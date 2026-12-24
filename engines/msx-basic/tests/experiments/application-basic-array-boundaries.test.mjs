import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('array dimensions and subscripts truncate fractions before validation', () => {
  assert.equal(runApplicationBasic('10 DIM A(-.1):PRINT A(0)'), ' 0 \n');
  assert.equal(runApplicationBasic('10 DIM A(0):PRINT A(-.1)'), ' 0 \n');
  assert.equal(runApplicationBasic('10 DIM A(1):A(1.9)=7:PRINT A(1)'), ' 7 \n');
});

test('array input, bounds and duplicates use distinct MSX error categories', () => {
  for(const source of ['10 DIM A(-1)','10 DIM A(1):PRINT A(-1)']) assert.match(runApplicationBasic(source),/\?FC ERROR/);
  for(const source of ['10 DIM A(32768)','10 A(32768)=1']) assert.match(runApplicationBasic(source),/Overflow/);
  for(const source of ['10 A(11)=1','10 DIM A(0):PRINT A(1)','10 DIM A(32767)']) assert.match(runApplicationBasic(source),/\?BS ERROR/);
  assert.match(runApplicationBasic('10 DIM A(1):DIM A(1)'),/\?DD ERROR/);
});
