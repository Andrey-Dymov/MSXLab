import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('LLIST sends selected program lines to the virtual printer',()=>{
 const printer=[];
 const source='10 LLIST 30-40\n20 END\n30 REM FIRST\n40 REM SECOND\n50 REM THIRD';
 runApplicationBasic(source,{writePrinter:c=>printer.push(c)});
 const text=String.fromCharCode(...printer);
 assert.match(text,/30 REM FIRST/);
 assert.match(text,/40 REM SECOND/);
 assert.doesNotMatch(text,/20 END|50 REM THIRD/);
});

test('LLIST without a range prints the complete program',()=>{
 const printer=[];
 runApplicationBasic('10 LLIST\n20 END',{writePrinter:c=>printer.push(c)});
 const text=String.fromCharCode(...printer);
 assert.match(text,/10 LLIST/);
 assert.match(text,/20 END/);
});
