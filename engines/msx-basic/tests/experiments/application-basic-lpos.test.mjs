import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('LPOS reads the virtual printer column independently of screen output',()=>{
 const printer=[];
 const source='10 LPRINT "ABC";:PRINT LPOS(0);:LPRINT "D";:PRINT LPOS(0):END';
 assert.equal(runApplicationBasic(source,{writePrinter:c=>printer.push(c)}),' 3  4 \n');
 assert.deepEqual(printer,[65,66,67,68]);
});

test('LPOS returns to the start after a printer newline',()=>{
 const printer=[];
 const source='10 LPRINT "ABC":PRINT LPOS(0):END';
 assert.equal(runApplicationBasic(source,{writePrinter:c=>printer.push(c)}),' 0 \n');
});
