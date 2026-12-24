import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('DEFINT A-Z assigns integer defaults to numeric variables and arrays', () => {
  const out=runApplicationBasic('10 DEFINT A-Z\n20 A=7/6:B(0)=2.8:C=-1.9\n30 PRINT A;A%;B(0);C:END');
  assert.doesNotMatch(out,/ERROR/);
  assert.match(out,/\b1\s+1\s+2\s+-1/);
});

test('DEFINT accepts individual letters and ranges without changing other variables or strings', () => {
  const out=runApplicationBasic('10 DEFINT A,C-E\n20 A=1.8:B=1.8:C=1.8:E=1.8:A$="OK"\n30 PRINT A;B;C;E;A$:END');
  assert.doesNotMatch(out,/ERROR/);
  assert.match(out,/1\s+1\.8\s+1\s+1\s*OK/);
});

test('DEFINT rejects incomplete or reversed ranges', () => {
  for(const statement of ['DEFINT A-', 'DEFINT Z-A', 'DEFINT A,'])
    assert.match(runApplicationBasic(`10 ${statement}\n20 END`), /ERROR/);
});

test('DEFINT in CHICKENS.BAS and FINDTHEM.BAS source fragments', () => {
  // Exact statement fragments from the two locally stored MSX-10Liners games.
  const chickens='10 DEFINTA-Z:K=32:DIMJ(K),D(K),Q(K):O=1280:N=6144:D=N\n20 PRINT K;D:END';
  const findthem='10 DEFINTA-Z:Z=4:Q=16:K=Q*2\n20 PRINT Z;Q;K:END';
  assert.match(runApplicationBasic(chickens), /32\s+6144/);
  assert.match(runApplicationBasic(findthem), /4\s+16\s+32/);
});

test('CLEAR, RUN and NEW reset DEFINT defaults', () => {
  for (const reset of ['CLEAR', 'RUN', 'NEW']) {
    const m=createMachine({dialect:'msx'}); m.initialize();
    if(reset==='RUN') m.loadText('10 A=1.5:PRINT A:END');
    m.processLine('DEFINT A-Z');
    m.clearOutput(); m.processLine(reset);
    if(reset!=='RUN') m.processLine('A=1.5:PRINT A');
    assert.match(m.getOutput(),/1\.5/);
  }
});
