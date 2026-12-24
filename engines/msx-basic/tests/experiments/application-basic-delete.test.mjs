import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('direct DELETE removes an inclusive range and retains program lines', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 A=1\n20 A=2\n30 A=3\n40 A=4');
  m.processLine('DELETE 20-30');
  assert.equal(m.saveText(),'10 A=1\n40 A=4\n');
});

test('direct DELETE handles single and open ranges', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 A=1\n20 A=2\n30 A=3\n40 A=4');
  m.processLine('DELETE 20');m.processLine('DELETE -10');m.processLine('DELETE 40-');
  assert.equal(m.saveText(),'30 A=3\n');
});

test('direct DELETE rejects a missing endpoint without changing the program', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 A=1\n20 A=2\n30 A=3');const before=m.saveText();
  m.processLine('DELETE 10-25');assert.equal(m.saveText(),before);
  assert.match(m.getOutput(),/FC ERROR|Illegal function call/i);
});

test('direct DELETE accepts dot for the last line in single and range forms', () => {
  for(const [command,remaining] of [['DELETE .','10 A=1\n30 A=3\n'],['DELETE .-30','10 A=1\n'],['DELETE 10-.','30 A=3\n']]){
    const m=createMachine({dialect:'msx'});m.initialize();
    m.loadText('10 A=1\n20 A=2\n30 A=3');m.state.msxLastExecutedLine=20;
    m.processLine(command);assert.equal(m.saveText(),remaining);
  }
});
