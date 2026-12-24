import test from 'node:test';
import assert from 'node:assert/strict';
import { addSample, forecast, averageSpeeds } from '../../src/browser/burndown.mjs';

test('forecast uses net observed speed and includes idle time', () => {
  let samples = addSample([], 0, 20, 100);
  samples = addSample(samples, 1000, 30, 100);
  assert.equal(forecast(samples), 8000);
  samples = addSample(samples, 2000, 30, 100);
  assert.equal(forecast(samples), 16000);
});
test('no forecast for no progress, regression, or completion', () => {
  assert.equal(forecast([{time: 0, covered: 1, total: 10}]), null);
  assert.equal(forecast([{time: 0, covered: 2, total: 10}, {time: 1, covered: 2, total: 10}]), null);
  assert.equal(forecast([{time: 0, covered: 2, total: 10}, {time: 1, covered: 1, total: 10}]), null);
  assert.equal(forecast([{time: 0, covered: 2, total: 10}, {time: 1, covered: 10, total: 10}]), null);
});
test('stationary observations coalesce and progress changes remain', () => {
  let samples = addSample([], 0, 1, 10);
  samples = addSample(samples, 30000, 1, 10);
  samples = addSample(samples, 60000, 1, 10);
  assert.equal(samples.length, 2); assert.equal(samples.at(-1).time, 60000);
  samples = addSample(samples, 90000, 2, 10);
  assert.equal(samples.length, 3); assert.equal(samples.at(-1).covered, 2);
});

test('speed graph measures cumulative bytes per minute including idle time and corrections', () => {
  const points = averageSpeeds([{time: 0, covered: 20}, {time: 60000, covered: 30}, {time: 120000, covered: 30}, {time: 180000, covered: 17}]);
  assert.deepEqual(points.map(p => p.value), [10, 5, -1]);
  assert.deepEqual(averageSpeeds([{time: 0, covered: 20}]), []);
});
