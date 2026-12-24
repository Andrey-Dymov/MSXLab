import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('CONT after STOP starts program output on a separate line', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();
  m.loadText('10 PRINT "BEFORE"\n20 STOP\n30 PRINT "AFTER":END');m.run();m.processLine('CONT');
  assert.equal(m.getOutput(),'BEFORE\r\nBreak in 20\r\nAFTER\r\n');
});
