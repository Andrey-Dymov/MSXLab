// WebMSX PSG envelope phase at its sample cadence, not a complete AY device.
// Hardware timing, mixer, browser audio and interrupt scheduling are separate.
export class PsgEnvelopeClock {
  #period = 1;
  #counter = 1;
  #level = 0;
  #direction = 0;
  #continue = false;
  #attack = false;
  #alternate = false;
  #hold = false;
  get state() {
    return {period:this.#period,counter:this.#counter,level:this.#level,direction:this.#direction,
      continue:this.#continue,attack:this.#attack,alternate:this.#alternate,hold:this.#hold};
  }
  setPeriod(period) {
    if (!Number.isInteger(period) || period < 0 || period > 0xffff) throw new RangeError('Envelope period must be 0–65535');
    if (this.#period === period) return;
    this.#period = period < 1 ? 1 : period;
  }
  #cycle(alternate, hold) {
    if (alternate !== hold) this.#attack = !this.#attack;
    this.#level = this.#attack ? 0 : 15;
    this.#direction = hold ? 0 : this.#attack ? 1 : -1;
  }
  setShape(shape) {
    if (!Number.isInteger(shape) || shape < 0 || shape > 15) throw new RangeError('Envelope shape must be 0–15');
    this.#continue = !!(shape & 8); this.#attack = !!(shape & 4);
    this.#alternate = !!(shape & 2); this.#hold = !!(shape & 1);
    this.#cycle(false, false);
  }
  nextSample() {
    if (this.#direction !== 0) {
      this.#counter++;
      if (this.#counter >= this.#period) {
        this.#counter = 0; this.#level += this.#direction;
        if (this.#level < 0 || this.#level > 15) {
          if (this.#continue) this.#cycle(this.#alternate, this.#hold);
          else { this.#attack = true; this.#cycle(true, true); }
        }
      }
    }
    return this.#level;
  }
}
