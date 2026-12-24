import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('LINE reports coordinate overflow at either endpoint',()=>{
 for(const statement of ['LINE (32768,10)-(20,20)','LINE (10,-32769)-(20,20)','LINE (10,10)-(32768,20)','LINE (10,10)-STEP(20,-32769)']){
  const source=`10 ON ERROR GOTO 100\n20 SCREEN 2:${statement}\n30 END\n100 PRINT ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),' 6  20 \n');
 }
});
