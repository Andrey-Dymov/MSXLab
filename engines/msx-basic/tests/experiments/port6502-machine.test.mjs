import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

test('initializes the Apple BASIC environment and stores, replaces and lists lines', () => {
  const machine = createMachine(); machine.initialize();
  assert.match(machine.getOutput(), /BYTES FREE/);
  machine.clearOutput(); machine.loadText('20 PRINT 2\n10 REM ONE\n30 END\n');
  assert.equal(machine.saveText(), '10 REM ONE\n20 PRINT 2\n30 END\n');
  machine.processLine('20 PRINT 3');
  assert.equal(machine.saveText(), '10 REM ONE\n20 PRINT 3\n30 END\n');
  machine.processLine('10');
  assert.equal(machine.saveText(), '20 PRINT 3\n30 END\n');
});
test('executes expressions, loops, arrays and data in the assembled machine', () => {
  const machine = createMachine(); machine.initialize(); machine.clearOutput();
  machine.processLine('PRINT 1+1'); assert.equal(machine.getOutput(), ' 2 \r\n');
  machine.clearOutput(); machine.loadText('10 DATA 5,7\n20 READ A,B\n30 FOR I=1 TO 2\n40 PRINT A+B+I\n50 NEXT I\n60 END');
  machine.run(); assert.equal(machine.getOutput(), ' 13 \r\n 14 \r\n');
});
test('reports missing host services instead of silently succeeding', () => {
  const machine = createMachine(); machine.initialize();
  assert.throws(() => machine.processLine('SAVE "TEST"'), /file writing is not available/);
});
test('reports explicitly supplied output to the host', () => {
  const bytes = [], machine = createMachine({ writeChar: byte => bytes.push(byte) });
  machine.initialize(); assert.equal(String.fromCharCode(...bytes), machine.getOutput());
});

test('host-backed channel writes and reads BASIC data', () => {
  const files = new Map();
  const host = { openChannel(name, mode) {
    if (mode[0] === 'r' && !files.has(name)) return null;
    if (mode[0] === 'w') files.set(name, []);
    if (mode[0] === 'a' && !files.has(name)) files.set(name, []);
    let position = 0;
    return { read() { return position < files.get(name).length ? files.get(name)[position++] : -1; }, write(byte) { files.get(name).push(byte); return true; }, close() {} };
  } };
  const m = createMachine(host); m.initialize(); m.clearOutput();
  m.loadText('10 OPEN 1,"T","OUTPUT"\n20 PRINT#1,"ADA";",";30\n30 CLOSE 1\n40 OPEN 1,"T","INPUT"\n50 INPUT#1,N$,A\n60 CLOSE 1\n70 PRINT N$;" IS ";A\n80 END');
  m.run(); assert.equal(m.getOutput(), 'ADAIS  30 \r\n');
  assert.equal(String.fromCharCode(...files.get('T')), 'ADA, 30 \r\n');
});
test('uses host file callbacks for SAVE and LOAD', () => {
  const files = new Map(), m = createMachine({readFile: name => files.get(name) ?? null, writeFile(name, value) { files.set(name,value); return true; }});
  m.initialize(); m.loadText('10 PRINT 1+1\n20 END'); m.processLine('SAVE "P.BAS"');
  assert.equal(files.get('P.BAS'), '10 PRINT 1+1\n20 END\n');
  m.processLine('NEW'); assert.equal(m.saveText(), '');
  m.processLine('LOAD "P.BAS"'); assert.equal(m.saveText(), '10 PRINT 1+1\n20 END\n');
});
