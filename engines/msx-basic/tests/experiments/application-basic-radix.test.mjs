import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(src) {const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(src);m.run({maxStatements:100});return m.getOutput();}
test('HEX$, OCT$, BIN$ convert signed and fractional values',()=>{
 const out=execute('10 PRINT HEX$(255);" ";HEX$(-1);" ";OCT$(8);" ";BIN$(5);" ";HEX$(1.9):END');
 assert.doesNotMatch(out,/ERROR/);assert.match(out,/FF FFFF 10 101 1/);
});
test('out-of-range conversion raises an error',()=>{
 assert.match(execute('10 PRINT HEX$(65536):END'),/Overflow|ERROR/i);
});
