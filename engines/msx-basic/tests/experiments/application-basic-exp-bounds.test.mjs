import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('EXP rejects the measured MSX overflow cases', () => {
  for (const n of [145.5,-150,200,-200]) {
    let error;runApplicationBasic(`10 PRINT EXP(${n})`,{reportError(info){error=info;}});
    assert.equal(error?.code,'OV');
  }
  for (const n of [145,-147]) {
    let error;runApplicationBasic(`10 PRINT EXP(${n})`,{reportError(info){error=info;}});
    assert.equal(error,undefined);
  }
});
