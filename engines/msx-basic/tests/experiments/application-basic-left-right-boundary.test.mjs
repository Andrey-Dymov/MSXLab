import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('LEFT$ and RIGHT$ lengths respect the MSX byte range',()=>{
 for(const fn of ['LEFT$','RIGHT$'])for(const [count,expected] of [[-1,'ERROR 5  20 \n'],[255,' 3 \n'],[256,'ERROR 5  20 \n']]){
  const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(${fn}("ABC",${count})):END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});

test('LEFT$ and RIGHT$ truncate checked fractional lengths before validation',()=>{
 for(const fn of ['LEFT$','RIGHT$'])for(const [count,expected] of [[-0.1,' 0 \n'],[0.9,' 0 \n'],[255.9,' 3 \n'],[256.1,'ERROR 5  20 \n']]){
  const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(${fn}("ABC",${count})):END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});
