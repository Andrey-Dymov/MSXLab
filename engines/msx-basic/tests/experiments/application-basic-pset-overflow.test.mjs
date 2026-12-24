import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('PSET and PRESET report coordinate overflow',()=>{
 for(const statement of ['PSET (32768,10)','PSET (10,-32769)','PRESET (32768,10)','PRESET (10,-32769)']){
  const source=`10 ON ERROR GOTO 100\n20 SCREEN 2:${statement}\n30 END\n100 PRINT ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),' 6  20 \n');
 }
});
