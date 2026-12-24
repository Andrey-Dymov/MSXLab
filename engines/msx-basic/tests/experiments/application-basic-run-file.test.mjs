import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('RUN of an ASCII BASIC file replaces the program and clears variables', () => {
  const result=runApplicationBasic('10 S=10\n20 RUN "SECOND.BAS"\n30 PRINT "OLD"',{
    readFile(name) {return name==='SECOND.BAS' ? '20 PRINT S\n30 END' : null;},
  });
  assert.match(result,/\b0\b/);assert.doesNotMatch(result,/OLD/);
});

test('RUN of a missing file reports an error', () => {
  let error;
  const machine=createMachine({dialect:'msx',readFile(){return null;},reportError(info){error=info;}});
  machine.initialize();machine.clearOutput();machine.loadText('10 RUN "MISSING.BAS"\n20 PRINT "OLD"');machine.run();
  assert.equal(error?.code,'FD');
  assert.equal(machine.saveText(),'');
});
