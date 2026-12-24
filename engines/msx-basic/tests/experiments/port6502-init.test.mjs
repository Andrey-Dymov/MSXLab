import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialization } from '../../src/experiments/application-basic/port6502/init.mjs';

test('initializes state, free space and empty program in C-port order', () => {
  const state = { MEM: new Uint8Array(65536), B: { CURLIN: 7 }, SP: 0 }, log = [];
  const init = createInitialization(state, {pushByte: n => log.push(['push', n]), crdo: () => log.push('CR'), reason: () => log.push('check'), out: text => log.push(text), runc: () => log.push('runc')});
  init.INIT();
  assert.equal(state.B.TXTTAB, 0x2a01); assert.equal(state.B.VARTAB, 0x2a03);
  assert.equal(state.B.CURLIN, 0xff00); assert.equal(state.B.MEMSIZ, 0xbfff);
  assert.equal(state.MEM[0x1fd], 1); assert.equal(state.MEM[0x1fc], 1);
  assert.equal(state.MEM[0x2a01], 0); assert.equal(state.MEM[0x2a02], 0);
  assert.deepEqual(log, [['push', 0], 'CR', 'check', '38398', ' BYTES FREE', 'CR', 'runc']);
});
