import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('LIST dot refers to the current executed program line',()=>{
 const result=runApplicationBasic('10 LIST .\n20 END');
 assert.match(result,/10 LIST/);
 assert.doesNotMatch(result,/20 END/);
});

test('LLIST range can end at the last executed line',()=>{
 const printed=[];
 const source='10 REM FIRST\n20 REM SECOND\n30 LLIST 10-.\n40 END';
 runApplicationBasic(source,{writePrinter:c=>printed.push(c)});
 const text=String.fromCharCode(...printed);
 assert.match(text,/10 REM FIRST/);assert.match(text,/20 REM SECOND/);assert.match(text,/30 LLIST/);
 assert.doesNotMatch(text,/40 END/);
});
