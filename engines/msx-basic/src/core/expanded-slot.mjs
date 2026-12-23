// One expanded MSX primary slot. Port A8 selects the primary externally;
// the four 16 KiB secondary selections are held in this slot's $FFFF register.
export class ExpandedSlot {
  #slots; #selection = 0;
  constructor(slots) {
    if (!Array.isArray(slots) || slots.length !== 4 || slots.some(s => s !== null && (typeof s?.read !== 'function' || typeof s?.write !== 'function'))) throw new TypeError('Expected four slot devices or null');
    this.#slots = slots.slice();
  }
  get selection() { return this.#selection; }
  read(address) {
    if (!Number.isInteger(address) || address < 0 || address > 0xffff) throw new RangeError('Address must be 0–65535');
    if (address === 0xffff) return (~this.#selection) & 255;
    return this.#slots[(this.#selection >>> ((address >>> 14) * 2)) & 3]?.read(address) ?? 255;
  }
  write(address, value) {
    if (!Number.isInteger(address) || address < 0 || address > 0xffff || !Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Invalid address or byte');
    if (address === 0xffff) { this.#selection = value; return; }
    this.#slots[(this.#selection >>> ((address >>> 14) * 2)) & 3]?.write(address, value);
  }
}
