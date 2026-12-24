import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('CHR$ truncates checked fractional arguments before the byte range check',()=>{
  for(const [value,expected] of [[-1,'ERROR 5  20 \n'],[-0.1,' 0 \n'],[0,' 0 \n'],[0.9,' 0 \n'],[255,' 255 \n'],[255.9,' 255 \n'],[256,'ERROR 5  20 \n'],[256.1,'ERROR 5  20 \n']]){
    const source=`10 ON ERROR GOTO 100\n20 PRINT ASC(CHR$(${value})):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});
