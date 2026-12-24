import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('PAINT converts color to an integer before checking its range',()=>{
 for(const value of ['-.1','15.9']){
  const source=`10 ON ERROR GOTO 100\n20 SCREEN 2:PAINT (10,10),${value}\n30 PRINT "OK":END\n100 PRINT ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),'OK\n');
 }
});
