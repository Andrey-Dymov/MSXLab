import { PsgToneClock } from './psg-tone-clock.mjs';

// MSX PSG register-facing state matching the tested WebMSX behavior. This is
// not an AY audio generator, timer, envelope or complete joystick model.
export class PsgRegisters {
  #registers = new Uint8Array(16);
  #selected = 0;
  #tones = [new PsgToneClock(), new PsgToneClock(), new PsgToneClock()];
  #readController;
  #onControllerPin8;

  constructor({ readController, onControllerPin8 } = {}) {
    if (readController !== undefined && typeof readController !== 'function') throw new TypeError('readController must be a function');
    if (onControllerPin8 !== undefined && typeof onControllerPin8 !== 'function') throw new TypeError('onControllerPin8 must be a function');
    this.#readController = readController;
    this.#onControllerPin8 = onControllerPin8;
    this.#registers[15] = 0x0f; // WebMSX PSG power-on state.
  }
  get selected() { return this.#selected; }
  get toneStates() { return this.#tones.map(tone => tone.state); }
  nextToneSample() { return this.#tones.map(tone => tone.nextSample()); }
  get registers() { return this.#registers.slice(); }
  get effective() {
    const r = this.#registers;
    return {
      tonePeriods: [r[0] | ((r[1] & 15) << 8), r[2] | ((r[3] & 15) << 8), r[4] | ((r[5] & 15) << 8)],
      noisePeriod: r[6] & 31,
      amplitudes: [r[8] & 31, r[9] & 31, r[10] & 31],
      envelopePeriod: r[11] | (r[12] << 8), envelopeShape: r[13] & 15,
      mixer: r[7], portAOutput: !!(r[7] & 0x40), portBOutput: !!(r[7] & 0x80),
    };
  }
  write(port, value) {
    if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('PSG write requires a byte');
    if (port === 0xa0) { this.#selected = value > 15 ? 0 : value; return; }
    if (port !== 0xa1) throw new RangeError('Unsupported PSG write port');
    this.#registers[this.#selected] = value;
    if (this.#selected <= 5) {
      const channel = this.#selected >>> 1, index = channel * 2;
      this.#tones[channel].setPeriod(this.#registers[index] | ((this.#registers[index + 1] & 15) << 8));
    }
    if (this.#selected === 15 && this.#onControllerPin8) {
      this.#onControllerPin8(0, (value >>> 4) & 1);
      this.#onControllerPin8(1, (value >>> 5) & 1);
    }
  }
  read(port) {
    if (port !== 0xa2) throw new RangeError('Unsupported PSG read port');
    if (this.#selected !== 14) return this.#registers[this.#selected];
    if (!this.#readController) throw new Error('PSG input port requires a controller/cassette input provider');
    const value = this.#readController((this.#registers[15] >>> 6) & 1);
    if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Controller input must be a byte');
    return value;
  }
}
