import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
test('MSX powers are left associative with unary minus outside powers',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText('10 PRINT 2^3^2;-2^2;2^-2:END');m.run({maxStatements:100});
 const out=m.getOutput();assert.doesNotMatch(out,/ERROR/);assert.match(out,/64\s+-4\s+0?\.25/);
});
