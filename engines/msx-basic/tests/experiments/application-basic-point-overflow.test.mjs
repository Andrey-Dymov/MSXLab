import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('POINT reports overflow for coordinates outside the integer range',()=>{
 for(const expression of ['POINT(32768,10)','POINT(10,-32769)']){
  const source=`10 ON ERROR GOTO 100\n20 SCREEN 2:A=${expression}\n30 END\n100 PRINT ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),' 6  20 \n');
 }
});
