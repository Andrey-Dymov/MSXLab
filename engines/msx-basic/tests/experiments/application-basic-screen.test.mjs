import test from 'node:test';
import assert from 'node:assert/strict';
import { createScreenBuffer } from '../../src/experiments/application-basic/screen-buffer.mjs';

test('positions and overwrites text, then clears the screen', () => {
  const screen = createScreenBuffer();
  screen.locate(2, 1);
  for (const c of 'ABC') screen.write(c.charCodeAt(0));
  screen.locate(3, 1); screen.write('Z'.charCodeAt(0));
  assert.equal(screen.text(), '\n  AZC');
  screen.clear(); assert.equal(screen.text(), '');
});
test('carriage return and line feed advance the cursor', () => {
  const screen = createScreenBuffer();
  for (const c of 'one\r\ntwo') screen.write(c.charCodeAt(0));
  assert.equal(screen.text(), 'one\ntwo');
});
