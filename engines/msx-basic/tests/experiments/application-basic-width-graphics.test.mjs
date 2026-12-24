import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('WIDTH in SCREEN 2 updates the last text mode without changing the graphics display',()=>{
 const widths=[];
 runApplicationBasic('10 SCREEN 0:SCREEN 2:WIDTH 39:SCREEN 0:END',{setTextWidth:n=>widths.push(n)});
 assert.equal(widths.at(-1),39);
});

test('WIDTH in SCREEN 2 respects the previous SCREEN 1 limit',()=>{
 const source='10 ON ERROR GOTO 100\n20 SCREEN 1:SCREEN 2:WIDTH 39\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END';
 assert.equal(runApplicationBasic(source),'ERROR 5  20 \n');
});

test('text modes retain their selected widths after graphics mode',()=>{
 const widths=[];
 runApplicationBasic('10 SCREEN 1:WIDTH 20:SCREEN 2:WIDTH 25:SCREEN 1:END',{setTextWidth:n=>widths.push(n)});
 assert.equal(widths.at(-1),25);
});
