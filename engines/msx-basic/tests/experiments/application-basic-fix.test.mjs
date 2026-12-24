import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('FIX truncates positive and negative values toward zero',()=>{
 for(const [input,expected] of [['1.23',' 1 \n'],['-1.99','-1 \n'],['-0.5',' 0 \n'],['32768.9',' 32768 \n']]){
  assert.equal(runApplicationBasic(`10 PRINT FIX(${input}):END`),expected);
 }
});

test('FIX handles numeric expressions and leaves unrelated text and names alone',()=>{
 assert.equal(runApplicationBasic('10 FIX1=7:PRINT "FIX(A)";FIX1;FIX (3/2):REM FIX(9)\n20 END'),'FIX(A) 7  1 \n');
 const source='10 ON ERROR GOTO 100\n20 A=FIX("A")\n30 END\n100 PRINT "ERROR";ERR;ERL:END';
 assert.equal(runApplicationBasic(source),'ERROR 13  20 \n');
});
