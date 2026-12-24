import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MSX profile reports the ROM undefined line message', () => {
  assert.match(runApplicationBasic('10 RESTORE 15\n20 END'),/Undefined line number in 10/);
  assert.match(runApplicationBasic('10 GOTO 15\n20 END'),/Undefined line number in 10/);
});

test('6502 profile preserves its original US error', () => {
  const m=createMachine();m.initialize();m.clearOutput();m.loadText('10 GOTO 15\n20 END');m.run();
  assert.match(m.getOutput(),/\?US ERROR IN 10/);
});
