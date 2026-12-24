import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

function run(source) {
  const machine=createMachine({dialect:'msx'}); machine.initialize(); machine.clearOutput();
  machine.loadText(source); machine.run({maxStatements:1000}); return machine.getOutput();
}

test('integer division truncates both operands and signed quotient', () => {
  const source=String.raw`10 PRINT 7\2;-7\2;7.9\2.9;-7.9\2.9;7\-2;0\2:END`;
  assert.match(run(source),/3\s+-3\s+3\s+-3\s+-3\s+0/);
});
test('MSX precedence: multiply and floating divide before integer division, then addition', () => {
  const source=String.raw`10 PRINT 8\3*2;8/3\2;8\3\2;1+8\3:END`;
  assert.match(run(source),/1\s+1\s+1\s+3/);
});
test('zero divisor and operand overflow are catchable as ERR 11 and 6', () => {
  const source=String.raw`10 ON ERROR GOTO 100
20 A=1\0:PRINT "BAD"
30 A=32768\1:PRINT "BAD"
40 END
100 PRINT ERR;ERL:RESUME NEXT`;
  const out=run(source); assert.match(out,/11\s+20/); assert.match(out,/6\s+30/);
});
test('PAL ROM accepts fractional boundary operands after truncation and yields positive 32768', () => {
  const out=run(String.raw`10 PRINT -32768\-1;32767.9\1;-32768.9\1:END`);
  assert.match(out,/32768\s+32767\s+-32768/);
  assert.doesNotMatch(out,/ERROR/);
});
