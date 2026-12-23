// Single tone phase at WebMSX PSGAudio's sample cadence (one sample per 32
// emulated CPU clocks). This is not a full AY generator or an audio renderer.
export class PsgToneClock {
  #period = 0;
  #counter = 0;
  #level = 0;
  get state() { return { period: this.#period, counter: this.#counter, level: this.#level }; }
  setPeriod(period) {
    if (!Number.isInteger(period) || period < 0 || period > 0x0fff) throw new RangeError('Tone period must be 0–4095');
    if (this.#period === period) return;
    if (period < 2) { this.#period = 0; this.#level = 1; }
    else this.#period = period;
  }
  nextSample() {
    if (this.#period > 0) {
      this.#counter += 2;
      if (this.#counter >= this.#period) {
        this.#counter = (this.#counter - this.#period) & 1;
        this.#level = this.#level ? 0 : 1;
      }
    }
    return this.#level;
  }
}
