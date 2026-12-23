import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWebMsxAudioClock } from '../../src/core/webmsx-audio-clock.mjs';

test('clock preserves fractional pulses and delegates to the existing socket', () => {
  let pulses = 0;
  const socket = { audioClockPulse32() { assert.equal(this, socket); pulses++; } };
  const clock = createWebMsxAudioClock({ getAudioSocket: () => socket });
  assert.equal(clock.advanceBaseCycles(31), 0);
  assert.equal(clock.pendingBaseCycles, 31);
  assert.equal(clock.advanceBaseCycles(1), 1);
  assert.equal(clock.advanceBaseCycles(65), 2);
  assert.equal(clock.pendingBaseCycles, 1);
  assert.equal(pulses, 3);
});

test('invalid devices and cycle counts fail without advancing', () => {
  assert.throws(() => createWebMsxAudioClock({}), TypeError);
  let pulses = 0;
  const clock = createWebMsxAudioClock({ getAudioSocket: () => ({ audioClockPulse32() { pulses++; } }) });
  for (const value of [-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => clock.advanceBaseCycles(value), RangeError);
  }
  assert.equal(pulses, 0);
  assert.equal(clock.pendingBaseCycles, 0);
});
