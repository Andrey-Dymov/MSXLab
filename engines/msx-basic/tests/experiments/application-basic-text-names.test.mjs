import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

test('PRINT, LOCATE and VPOKE share the name table in SCREEN 0 and SCREEN 1', () => {
  for (const [mode, base, stride] of [[0,0,40],[1,0x1800,32]]) {
    let display;
    const machine=createMachine({dialect:'msx',setTextBuffer(buffer) { display=buffer; }});
    machine.initialize();
    machine.loadText(`10 SCREEN ${mode}:LOCATE 2,1:PRINT "A";\n20 VPOKE ${base+stride+3},66:END`);
    machine.run();
    assert.equal(machine.state.msxVideo.read(base+stride+2),65);
    assert.equal(display.rows()[1][2],65);
    assert.equal(display.rows()[1][3],66);
    assert.equal(machine.state.msxVideo.read(base+stride+3),66);
  }
});

test('VDP(2) selects the active name table and scrolling uses its contents', () => {
  const machine=createMachine({dialect:'msx'}); machine.initialize();
  machine.loadText('10 SCREEN 1:VDP(2)=7:VPOKE &H1C20,90:LOCATE 0,23:PRINT "X"\n20 END');
  machine.run();
  assert.equal(machine.state.msxVideo.register(2),7);
  assert.equal(machine.state.msxVideo.read(0x1c00),90);
  assert.equal(machine.state.msxTextBuffer.rows()[0][0],90);
});

test('SCREEN 0 WIDTH 32 centers the name table on its 40-column rows', () => {
  const machine=createMachine({dialect:'msx'}); machine.initialize();
  machine.loadText('10 SCREEN 0:WIDTH 32:LOCATE 0,1:PRINT "Z";:END'); machine.run();
  assert.equal(machine.state.msxVideo.read(44),90);
  assert.equal(machine.state.msxTextBuffer.rows()[1][0],90);
});

test('SCREEN 1 WIDTH 20 centers the name table on its 32-column rows', () => {
  const machine=createMachine({dialect:'msx'}); machine.initialize();
  machine.loadText('10 SCREEN 1:WIDTH 20:LOCATE 0,1:PRINT "Z";:END'); machine.run();
  assert.equal(machine.state.msxVideo.read(0x1800+38),90);
  assert.equal(machine.state.msxTextBuffer.rows()[1][0],90);
});
