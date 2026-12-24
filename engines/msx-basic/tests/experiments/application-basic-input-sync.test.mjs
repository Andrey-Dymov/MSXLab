import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('synchronous INPUT$ consumes already available characters',()=>{
  const keys=['A','B','C'];
  assert.equal(runApplicationBasic('10 A$=INPUT$(3):PRINT A$:END',{readChar:()=>keys.length?keys.shift():-1}),'ABC\n');
  assert.deepEqual(keys,[]);
});
test('synchronous INPUT$ stops when input is unavailable',()=>{
  let reads=0;
  assert.throws(()=>runApplicationBasic('10 A$=INPUT$(1):END',{readChar:()=>{reads++;return -1;}}),/нет доступных символов/);
  assert.ok(reads<=2);
});
