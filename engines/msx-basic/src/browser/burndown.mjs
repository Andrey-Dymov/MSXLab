const SAMPLE_INTERVAL = 5 * 60 * 1000;
const MAX_SAMPLES = 20000;

// Keep progress changes and one stationary observation per five minutes.
export function addSample(samples, time, covered, total) {
  if (!Number.isFinite(time) || !Number.isInteger(covered) || !Number.isInteger(total) || total <= 0 || covered < 0 || covered > total) throw new RangeError('Invalid progress sample');
  const valid = samples.filter(s => Number.isFinite(s.time) && Number.isInteger(s.covered) && s.total === total && s.covered >= 0 && s.covered <= total && s.time <= time);
  const last = valid.at(-1);
  if (last && time <= last.time) {
    if (time === last.time) valid[valid.length - 1] = { time, covered, total };
    return valid;
  }
  if (last && last.covered === covered && valid.length > 1 && valid.at(-2).covered === covered && time - valid.at(-2).time < SAMPLE_INTERVAL) valid[valid.length - 1] = { time, covered, total };
  else valid.push({ time, covered, total });
  return valid.slice(-MAX_SAMPLES);
}

// Average net progress over the displayed observation period, including idle time.
export function forecast(samples) {
  if (samples.length < 2) return null;
  const first = samples[0], last = samples.at(-1);
  const elapsed = last.time - first.time, progress = last.covered - first.covered;
  if (elapsed <= 0 || progress <= 0 || last.covered >= last.total) return null;
  const finish = last.time + (last.total - last.covered) * elapsed / progress;
  return Number.isFinite(finish) && finish <= 8640000000000000 ? finish : null;
}

// Cumulative average through each observation; negative values reflect corrections.
export function averageSpeeds(samples) {
  if (!samples.length) return [];
  const first = samples[0];
  return samples.slice(1).filter(sample => sample.time > first.time).map(sample => ({
    time: sample.time,
    value: (sample.covered - first.covered) * 60000 / (sample.time - first.time),
  }));
}
