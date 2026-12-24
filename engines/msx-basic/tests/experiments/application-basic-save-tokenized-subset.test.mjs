import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {parseTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container.mjs';

const disk = () => createBrowserFiles({getItem(){throw Error('in-memory');}});
test('ordinary SAVE writes tokenized BAS which LOAD can restore', () => {
  const files=disk(), m=createMachine({...files,dialect:'msx'});m.initialize();
  m.loadText('10 PRINT "X"\n20 END');m.processLine('SAVE "X.BAS"');
  const bytes=files.exportFile('X.BAS');assert.equal(bytes[0],255);
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line=>line.number),[10,20]);
  m.processLine('NEW');m.processLine('LOAD "X.BAS"');
  assert.match(m.saveText(),/^10 PRINT\s*"X"/m);assert.match(m.saveText(),/^20 END/m);
});

test('unsupported program leaves an existing target untouched', () => {
  const files=disk();files.importFile('X.BAS',Uint8Array.of(1,2,3));
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.loadText('10 PRINT 1.5');
  assert.throws(()=>m.processLine('SAVE "X.BAS"'));
  assert.deepEqual([...files.exportFile('X.BAS')],[1,2,3]);
});

test('SAVE restores and runs a single supported IF branch', () => {
  const files=disk(), m=createMachine({...files,dialect:'msx'});m.initialize();
  m.loadText('10 A=1\n20 IF A=1 THEN B=4\n30 POKE &HC100,B\n40 END');
  m.processLine('SAVE "X.BAS"');m.processLine('NEW');m.processLine('LOAD "X.BAS"');m.processLine('RUN');
  assert.equal(m.state.MEM[0xc100],4);
});

test('unsupported IF ELSE does not overwrite an existing target', () => {
  const files=disk();files.importFile('X.BAS',Uint8Array.of(7,8,9));
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.loadText('10 IF A=1 THEN B=2 ELSE B=3');
  assert.throws(()=>m.processLine('SAVE "X.BAS"'));
  assert.deepEqual([...files.exportFile('X.BAS')],[7,8,9]);
});

test('SAVE restores and runs a loop with a negative integer step', () => {
  const files=disk(), m=createMachine({...files,dialect:'msx'});m.initialize();
  m.loadText('10 FOR I=3 TO 1 STEP -1\n20 A=A+I\n30 NEXT I\n40 POKE &HC100,A\n50 END');
  m.processLine('SAVE "X.BAS"');m.processLine('NEW');m.processLine('LOAD "X.BAS"');m.processLine('RUN');
  assert.equal(m.state.MEM[0xc100],6);
});

test('unsupported fractional FOR step does not overwrite a target', () => {
  const files=disk();files.importFile('X.BAS',Uint8Array.of(7,8,9));
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.loadText('10 FOR I=3 TO 1 STEP -0.5\n20 NEXT I');
  assert.throws(()=>m.processLine('SAVE "X.BAS"'));
  assert.deepEqual([...files.exportFile('X.BAS')],[7,8,9]);
});
