import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('XOR is 16-bit and follows OR in precedence', () => {
  assert.match(runApplicationBasic('10 PRINT 5 XOR 3'), /6/);
  assert.match(runApplicationBasic('10 PRINT 1 XOR 1 OR 2'), /2/);
});
test('MSX bitwise overflow is OV', () => {
  let error;runApplicationBasic('10 PRINT 32768 AND 1',{reportError(info){error=info;}});
  assert.equal(error?.code,'OV');
});
test('EQV and IMP are 16-bit logical operators', () => {
  assert.match(runApplicationBasic('10 PRINT 5 EQV 3'), /-7/);
  assert.match(runApplicationBasic('10 PRINT 5 IMP 3'), /-5/);
  assert.match(runApplicationBasic('10 PRINT 1 OR 2 EQV 3'), /-1/);
});
