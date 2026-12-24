import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('TRON prints executed line numbers until TROFF', () => {
  const machine=createMachine({dialect:'msx'});
  machine.initialize();machine.clearOutput();
  machine.loadText('10 TRON\n20 PRINT "X";\n30 TROFF\n40 PRINT "Y";:END');
  machine.run({maxStatements:100});
  assert.equal(machine.getOutput(),'[20]X[30]Y');
});
