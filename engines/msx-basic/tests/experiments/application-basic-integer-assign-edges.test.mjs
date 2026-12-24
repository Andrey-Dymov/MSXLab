import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('MSX integer assignment truncates before checking signed 16-bit range',()=>{
 for(const [value,expected] of [[-32769,'ERROR 6  20 \n'],[-32768,'-32768 \n'],[-32767.5,'-32767 \n'],[-1.9,'-1 \n'],[-1.5,'-1 \n'],[-0.5,' 0 \n'],[0.5,' 0 \n'],[1.5,' 1 \n'],[1.9,' 1 \n'],[32766.5,' 32766 \n'],[32767,' 32767 \n'],[32767.5,' 32767 \n'],[32768,'ERROR 6  20 \n']]){
  const source=`10 ON ERROR GOTO 100\n20 A%=${value}\n30 PRINT A%:END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});

test('MSX integer array assignment truncates before checking signed 16-bit range',()=>{
 for(const [value,expected] of [[32767.5,' 32767 \n'],[32768,'ERROR 6  20 \n'],[-32768.5,'-32768 \n'],[-32769,'ERROR 6  20 \n'],[1.5,' 1 \n'],[-1.5,'-1 \n']]){
  const source=`10 ON ERROR GOTO 100:DIM A%(2)\n20 A%(1)=${value}\n30 PRINT A%(1):END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});

test('MSX integer array indexes follow checked signed and fractional bounds',()=>{
 for(const [index,expected] of [[0,' 17 \n'],[2,' 17 \n'],[3,'ERROR 9  20 \n'],[-1,'ERROR 5  20 \n'],[1.9,' 17 \n'],[-0.5,' 17 \n'],[2.9,' 17 \n'],[3.1,'ERROR 9  20 \n']]){
  const source=`10 ON ERROR GOTO 100:DIM A%(2)\n20 A%(${index})=17\n30 PRINT A%(${index}):END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});
