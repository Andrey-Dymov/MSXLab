import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(source){const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(source);m.run({maxStatements:500});return m.getOutput();}
test('DEF FN supports two local numeric parameters',()=>{
 const out=execute('10 X=7:Y=8:DEF FNP(X,Y)=X*10+Y\n20 PRINT FNP(2,3);X;Y:END');
 assert.doesNotMatch(out,/ERROR/);assert.match(out,/23\s+7\s+8/);
});
test('DEF FN keeps one argument working',()=>{
 const out=execute('10 DEF FNS(X)=X*X\n20 PRINT FNS(4):END');
 assert.doesNotMatch(out,/ERROR/);assert.match(out,/\b16\b/);
});
