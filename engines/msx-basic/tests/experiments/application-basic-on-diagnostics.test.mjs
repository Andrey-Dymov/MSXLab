// Corpus ON-category first-error diagnostics, not a conformance claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(source) {
  const machine=createMachine({dialect:'msx'});
  machine.initialize(); machine.clearOutput(); machine.loadText(source); machine.run({maxStatements:1000});
  return machine.getOutput();
}
test('ordinary ON expression GOTO works independently of timer events', () => {
  assert.match(execute('10 ON 1 GOTO 30\n20 PRINT "WRONG":END\n30 PRINT "OK":END'),/OK/);
});
test('ON INTERVAL and INTERVAL ON accept standard syntax', () => {
  assert.doesNotMatch(execute('10 ON INTERVAL=1 GOSUB 100\n20 END\n100 RETURN'),/ERROR/);
  assert.doesNotMatch(execute('10 INTERVAL ON\n20 END'),/ERROR/);
});
test('CALL TURBO ON reproduces a separate X-BASIC extension failure', () => {
  assert.match(execute('10 CALL TURBO ON\n20 END'),/\?SN ERROR/);
});
