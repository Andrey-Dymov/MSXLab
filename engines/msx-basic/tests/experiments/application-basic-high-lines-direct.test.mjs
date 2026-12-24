import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('direct-mode errors remain direct after running a high line', () => {
  const errors=[];
  const m=createMachine({dialect:'msx', reportError: error => errors.push(error)});
  m.initialize(); m.loadText('65529 END'); m.run({maxStatements:100});
  m.processLine('DEF FNA(X)=X+1');
  assert.equal(errors.at(-1)?.code,'ID');
  assert.equal(errors.at(-1)?.line,null);
});
