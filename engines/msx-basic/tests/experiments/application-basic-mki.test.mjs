import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('MKI$ converts signed integers to two little-endian bytes',()=>{
 for(const [number,low,high] of [[0,0,0],[4660,52,18],[-1,255,255],[-32768,0,128],[32767,255,127]]){
  const source=`10 A$=MKI$(${number}):PRINT LEN(A$);ASC(LEFT$(A$,1));ASC(RIGHT$(A$,1)):END`;
  assert.equal(runApplicationBasic(source),` 2  ${low}  ${high} \n`);
 }
});

test('MKI$ checks input and leaves ordinary names and text alone',()=>{
 for(const [arg,error] of [['32768',6],['-32769',6],['"A"',13]]){
  const source=`10 ON ERROR GOTO 100\n20 A$=MKI$(${arg})\n30 END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
 assert.equal(runApplicationBasic('10 MKI$="AB":PRINT "MKI$(1)";MKI$:REM MKI$(1)\n20 END'),'MKI$(1)AB\n');
});
