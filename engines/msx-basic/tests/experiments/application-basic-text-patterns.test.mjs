import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

test('text glyphs use VRAM: VPOKE and VDP(4) select and change the visible pattern', () => {
  const seen=[];
  const machine=createMachine({dialect:'msx',videoChanged(video){ seen.push(video.textPatternByte(65,0)); }});
  machine.initialize();
  machine.loadText('10 SCREEN 0:VPOKE &HA08,128\n20 SCREEN 1:VPOKE &H208,64\n30 VPOKE &H1208,192:VDP(4)=2:END');
  machine.run();
  assert.ok(seen.includes(128));
  assert.ok(seen.includes(64));
  assert.equal(machine.state.msxVideo.textPatternByte(65,0),192);
  assert.equal(machine.state.msxVideo.read(0x1208),192);
});

test('SCREEN 0 WIDTH 80 selects its $1000 character-pattern base', () => {
  const machine=createMachine({dialect:'msx'}); machine.initialize();
  machine.loadText('10 SCREEN 0:WIDTH 80:VPOKE &H1208,165:END'); machine.run();
  assert.equal(machine.state.msxVideo.register(4),2);
  assert.equal(machine.state.msxVideo.textPatternByte(65,0),165);
});

test('host can supply a model-specific character generator', () => {
  const patterns = new Uint8Array(2048); patterns[65 * 8] = 0xa8;
  const machine = createMachine({dialect:'msx', characterPatterns:patterns}); machine.initialize();
  assert.equal(machine.state.msxVideo.textPatternByte(65,0), 0xa8);
  machine.loadText('10 SCREEN 1:END'); machine.run();
  assert.equal(machine.state.msxVideo.textPatternByte(65,0), 0xa8);
});
