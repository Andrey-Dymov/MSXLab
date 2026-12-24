import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/experiments/application-basic/port6502/state.mjs';
import { createStorage } from '../../src/experiments/application-basic/port6502/storage.mjs';
import { createIO } from '../../src/experiments/application-basic/port6502/io.mjs';
import { createInitialization } from '../../src/experiments/application-basic/port6502/init.mjs';

test('assembled state, output and storage initialize as the C Apple port', () => {
  const state = createState(); let result = '';
  const io = createIO(state, {writeChar: c => result += String.fromCharCode(c)});
  state.services.io_close_all = io.io_close_all;
  state.services.def_clear = () => {};
  const storage = createStorage(state);
  const init = createInitialization(state, { pushByte: state.PSHA, crdo: io.CRDO, reason: storage.REASON, out: io.outs, runc: storage.RUNC });
  init.INIT();
  assert.equal(result, '\r\n38398 BYTES FREE\r\n');
  assert.equal(state.B.TXTTAB, 0x2a01);
  assert.equal(state.B.VARTAB, 0x2a03);
  assert.equal(state.B.ARYTAB, state.B.VARTAB);
});
