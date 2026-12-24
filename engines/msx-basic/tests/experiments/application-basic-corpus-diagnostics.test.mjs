// Temporary diagnostics of first-failure attribution; not conformance tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(source) {
  const machine=createMachine({dialect:'msx',openChannel(){return null;}});
  machine.initialize(); machine.clearOutput(); machine.loadText(source); machine.run({maxStatements:1000});
  return machine.getOutput();
}
test('VPEEK accepts integer division in its argument', () => {
  assert.doesNotMatch(execute('10 PRINT VPEEK(4):END'),/ERROR/);
  assert.match(execute(String.raw`10 VPOKE 4,67:PRINT VPEEK(8\2):END`),/\b67\b/);
  assert.match(execute(String.raw`10 PRINT 8\2:END`),/\b4\b/);
});
test('OPEN GRP with or without FOR OUTPUT produces graphical output', () => {
  for(const clause of ['AS #1','FOR OUTPUT AS #1']) {
    const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();
    m.loadText(`10 SCREEN 2:OPEN "GRP:" ${clause}:PSET(16,24),4:PRINT#1,"A";:END`);m.run({maxStatements:1000});
    assert.doesNotMatch(m.getOutput(),/ERROR/);
    assert.deepEqual(m.state.graphicsCursor,{x:24,y:24},'one character must advance once');
    assert.ok(Array.from({length:8},(_,row)=>m.state.msxVideo.read(0x310+row)).some(Boolean),'glyph must modify graphics VRAM');
  }
});
