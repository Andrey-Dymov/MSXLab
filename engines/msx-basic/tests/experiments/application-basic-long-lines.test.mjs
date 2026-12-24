import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MSX text accepts logical lines of 251 through 255 bytes and links the next line',()=>{
  for(let size=251;size<=255;size++) {
    const line='0 REM '+'X'.repeat(size-6);
    assert.equal(line.length,size);
    assert.equal(runApplicationBasic(`${line}\n10 PRINT 42\n20 END`),' 42 \n');
  }
});

test('direct input observes the same 255-byte limit; 256 is rejected',()=>{
  const machine=createMachine({dialect:'msx'});machine.initialize();
  machine.processLine('0 REM '+'X'.repeat(249));
  machine.processLine('10 PRINT 42');machine.clearOutput();machine.run();
  assert.match(machine.getOutput(),/42/);
  assert.throws(()=>machine.processLine('0 REM '+'X'.repeat(250)),/too long/);
});
