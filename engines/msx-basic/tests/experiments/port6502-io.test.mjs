import test from 'node:test';
import assert from 'node:assert/strict';
import { createIO } from '../../src/experiments/application-basic/port6502/io.mjs';
import { createState } from '../../src/experiments/application-basic/port6502/state.mjs';

test('CHRGET skips spaces and sets digit/end flags', () => {
  const state = createState(); state.B.TXTPTR = 0x200; state.MEM.set([0,32,49,58,0], 0x200); const io = createIO(state);
  assert.equal(io.CHRGET(), 49); assert.equal(state.C, false); assert.equal(state.Z, false);
  assert.equal(io.CHRGET(), 58); assert.equal(state.C, true); assert.equal(state.Z, true);
});
test('console output wraps, preserves characters and honors suppression', () => {
  const state = createState(); state.B.LINWID = 2; let output = ''; const io = createIO(state, {writeChar: c => output += String.fromCharCode(c)});
  io.outs('ABC'); assert.equal(output, 'AB\r\nC'); assert.equal(state.B.TRMPOS, 1);
  state.B.CNTWFL = 128; io.OUTDO(65); assert.equal(output, 'AB\r\nC');
});
test('channel read handles CRLF and non-LF after CR', () => {
  const state = createState(); const bytes = [...Buffer.from('A\rB\r\nC')]; const io = createIO(state, {openChannel: () => ({read: () => bytes.length ? bytes.shift() : -1})});
  assert.equal(io.io_open_channel(1, 'x', 'r'), true); const b = new Uint8Array(8);
  assert.equal(io.io_read_channel_line(1, b, b.length), 1); assert.equal(b[0], 65);
  assert.equal(io.io_read_channel_line(1, b, b.length), 1); assert.equal(b[0], 66);
  assert.equal(io.io_read_channel_char(1), 67); assert.equal(io.io_read_channel_char(1), -1);
});
