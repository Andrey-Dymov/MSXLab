import { PsgToneClock } from './psg-tone-clock.mjs';
import { PsgNoiseClock } from './psg-noise-clock.mjs';
import { PsgEnvelopeClock } from './psg-envelope-clock.mjs';

// Partial MSX PSG register and mono sample state matching tested WebMSX behavior.
// Audio scheduling, stereo and full joystick hardware are not implemented.
export class PsgRegisters {
  #registers = new Uint8Array(16);
  #selected = 0;
  #mixer = 0xff; // WebMSX audio reset, independent of raw R7.
  #noise = new PsgNoiseClock();
  #envelope = new PsgEnvelopeClock();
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
  get noiseState() { return this.#noise.state; }
  get envelopeState() { return this.#envelope.state; }
  // One mono sample at WebMSX PSG cadence. Stereo and browser audio are
  // separate; this is not a claim of cycle-accurate physical AY behaviour.
  nextSample() {
    const tones = this.nextToneSample();
    const noise = this.#noise.nextSample((this.#mixer & 0x38) !== 0x38);
    const envelope = this.#envelope.nextSample();
    let sample = 0;
    for (let channel = 0; channel < 3; channel++) {
      const amplitude = this.#registers[8 + channel];
      const level = amplitude & 0x10 ? envelope : amplitude & 15;
      if (!level || (!(this.#mixer & (1 << channel)) && !tones[channel]) || (!(this.#mixer & (8 << channel)) && !noise)) continue;
      sample += Math.pow(2, -(15 - level) / 2) * 0.28;
    }
    return sample;
  }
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
    if (this.#selected === 6) this.#noise.setPeriod(value & 31);
    if (this.#selected === 7) this.#mixer = value;
    if (this.#selected === 11 || this.#selected === 12) this.#envelope.setPeriod(this.#registers[11] | (this.#registers[12] << 8));
    if (this.#selected === 13) this.#envelope.setShape(value & 15);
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
