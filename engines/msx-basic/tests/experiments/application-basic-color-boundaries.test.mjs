import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('COLOR truncates fractional values and preserves omitted parameters', () => {
  const colors=[];
  const result=runApplicationBasic('10 COLOR 1.9,2.9,3.9:COLOR -.1,15.9:COLOR ,,7:END',{setColors(...values){colors.push(values);}});
  assert.doesNotMatch(result,/ERROR/);
  assert.deepEqual(colors,[[1,2,3],[0,15,3],[0,15,7]]);
  assert.match(runApplicationBasic('10 COLOR 16'),/FC ERROR/);
  assert.match(runApplicationBasic('10 COLOR -1'),/FC ERROR/);
});

test('COLOR permits one omitted second value and applies third value before extra-comma error', () => {
  const colors=[];
  const result=runApplicationBasic('10 COLOR ,:COLOR 1,:COLOR 1,,2,:END',{setColors(...values){colors.push(values);}});
  assert.match(result,/SN ERROR/);
  assert.deepEqual(colors,[[15,4,4],[1,4,4],[1,4,2]]);
  assert.match(runApplicationBasic('10 COLOR ,3,'),/Missing operand in 10/);
});
