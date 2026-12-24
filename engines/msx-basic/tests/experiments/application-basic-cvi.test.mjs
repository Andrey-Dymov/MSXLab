import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('CVI reads two little-endian bytes as a signed integer',()=>{
 const source='10 PRINT CVI(CHR$(52)+CHR$(18));CVI(CHR$(255)+CHR$(255));CVI(CHR$(0)+CHR$(128)):END';
 assert.equal(runApplicationBasic(source),' 4660 -1 -32768 \n');
});

test('CVI accepts a string variable and checks missing bytes and numeric argument',()=>{
 const source='10 A$="12":PRINT CVI (A$):END';
 assert.equal(runApplicationBasic(source),' 12849 \n');
 for(const [arg,error] of [['"A"',5],['1',13]]) {
  const program=`10 ON ERROR GOTO 100\n20 A=CVI(${arg})\n30 END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(program),`ERROR ${error}  20 \n`);
 }
});

test('CVI text inside strings and unrelated variable names are unchanged',()=>{
 assert.equal(runApplicationBasic('10 CVI1=7:PRINT "CVI(AB)";CVI1:REM CVI("AB")\n20 END'),'CVI(AB) 7 \n');
});
