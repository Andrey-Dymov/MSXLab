import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

test('CLS clears text and resets its cursor', () => {
  const m = createMachine({dialect:'msx'}); m.initialize();
  m.loadText('10 SCREEN 0:PRINT "ABC";:CLS:END'); m.run();
  assert.equal(m.getOutput(), '');
  assert.deepEqual(m.state.textCursor, {x:0,y:0});
});

test('CLS clears SCREEN 2 without removing sprites', () => {
  const m = createMachine({dialect:'msx'}); m.initialize();
  m.loadText('10 SCREEN 2:PUT SPRITE 0,(10,20),3,0:VPOKE 0,255:CLS:END'); m.run();
  assert.equal(m.state.msxVideo.read(0),0);
  assert.deepEqual(m.state.msxVideo.spritePosition(0),{x:10,y:20});
});
