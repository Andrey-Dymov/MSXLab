import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(src) {const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(src);m.run({maxStatements:100});return m.getOutput();}
test('VPEEK accepts 0..16383',()=>{
 const out=execute('10 VPOKE 0,17:VPOKE 16383,255:PRINT VPEEK(0);VPEEK(16383):END');
 assert.match(out,/17\s+255/);
});
test('VPEEK invalid MSX1 addresses signal BASIC errors',()=>{
 for(const n of [-1,16384,32767,65535])assert.match(execute(`10 PRINT VPEEK(${n}):END`),/Illegal function call|Overflow|ERROR/i);
});
