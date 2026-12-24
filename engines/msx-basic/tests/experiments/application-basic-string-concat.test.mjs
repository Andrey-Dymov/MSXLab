import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(src) {const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(src);m.run({maxStatements:1000});return m.getOutput();}
test('multiple concatenations and repeated evaluation',()=>{
 const out=execute('10 FOR I=1 TO 100:A$="map_"+CHR$(49)+"_"+CHR$(50)+".scr":NEXT I:PRINT A$:END');
 assert.doesNotMatch(out,/ERROR/);assert.match(out,/map_1_2\.scr/);
});
test('a concatenated string longer than 255 is rejected',()=>{
 const out=execute('10 A$=STRING$(200,65)+STRING$(56,66):END');
 assert.match(out,/ERROR/);
});
