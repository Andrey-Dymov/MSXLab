import test from 'node:test';
import assert from 'node:assert/strict';
import { createErrorHandlers } from '../../src/experiments/application-basic/port6502/errors.mjs';

test('error handler restores output, reports the code and current line, then recovers', () => {
  const state = { X: 2, B: { CNTWFL: 5, CURLIN: 42 }, RECOVER_ARMED: true }, log = [];
  const handler = createErrorHandlers(state, { releaseChannel: () => log.push('release'), crdo: () => log.push('CR'), out: text => log.push(text), stkini: () => log.push('stack'), recover: () => log.push('recover') });
  handler.ERROR();
  assert.equal(state.B.CNTWFL, 2);
  assert.deepEqual(log, ['release', 'CR', '?', 'SN', 'stack', ' ERROR', ' IN ', '42', 'recover']);
});
test('direct mode omits line and convenience handlers select error code', () => {
  const state = { X: 0, B: { CNTWFL: 0, CURLIN: 0xffff }, RECOVER_ARMED: false }, log = [];
  const handler = createErrorHandlers(state, { releaseChannel: () => {}, crdo: () => {}, out: text => log.push(text), stkini: () => {}, recover: () => assert.fail('unexpected recover') });
  handler.OMERR();
  assert.equal(state.X, 12); assert.equal(log.join(''), '?OM ERROR');
});
test('error callback provides a readable reason and the BASIC line', () => {
  const state = { X: 24, B: { CNTWFL: 0, CURLIN: 120 }, RECOVER_ARMED: false };
  let info;
  const handler = createErrorHandlers(state, { releaseChannel() {}, crdo() {}, out() {}, stkini() {}, recover() {}, reportError(value) { info = value; } });
  handler.ERROR();
  assert.deepEqual(info, { code: 'TM', line: 120, message: 'Несовпадение типов' });
  state.B.CURLIN = 0xffff;
  handler.ERROR();
  assert.equal(info.line, null);
});
test('specific file error is reported and transient detail is cleared even when trapped', () => {
  const state={X:28,B:{CNTWFL:0,CURLIN:50},RECOVER_ARMED:false,msxNextErrorDetail:{kind:'truncated'}};
  let info;const handler=createErrorHandlers(state,{releaseChannel(){},crdo(){},out(){},stkini(){},recover(){},reportError(value){info=value;}});
  handler.ERROR();assert.equal(info.kind,'truncated');assert.match(info.message,/обрезан/);assert.equal(state.msxNextErrorDetail,undefined);
  const trapped=new Error('caught');state.msxNextErrorDetail={kind:'file_not_found'};state.services={msxTrapError(){throw trapped;}};
  assert.throws(()=>handler.ERROR(),error=>error===trapped);assert.equal(state.msxNextErrorDetail,undefined);
});
