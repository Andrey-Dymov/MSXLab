// WebMSX-compatible PSG noise phase at its sample cadence, not a complete
// AY device or a claim about physical hardware timing. The caller decides
// whether noise is enabled in the mixer on each sample.
export class PsgNoiseClock {
  #period = 1;
  #counter = 1;
  #level = 0;
  #lfsr = 0x1fffe;
  get state() { return { period: this.#period, counter: this.#counter, level: this.#level, lfsr: this.#lfsr }; }
  setPeriod(period) {
    if (!Number.isInteger(period) || period < 0 || period > 31) throw new RangeError('Noise period must be 0–31');
    if (this.#period === period) return;
    this.#period = period < 1 ? 1 : period;
  }
  nextSample(enabled) {
    if (typeof enabled !== 'boolean') throw new TypeError('Noise mixer state must be boolean');
    if (enabled) {
      this.#counter++;
      if (this.#counter >= this.#period) {
        this.#counter = 0;
        this.#lfsr = (this.#lfsr >>> 1) | (((((this.#lfsr >>> 2) ^ this.#lfsr) & 1)) << 16);
        this.#level = this.#lfsr & 1;
      }
    }
    return this.#level;
  }
}
