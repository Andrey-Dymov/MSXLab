// Four unexpanded primary slots. Each slot device owns its mapping and may be
// RAM, ROM, or open bus. Secondary-slot expansion and hardware timing are not
// modeled here. Port A8 selects one primary slot per 16 KiB CPU page.
const byte = (value, label) => { if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError(`${label} must be a byte`); };
const address = value => { if (!Number.isInteger(value) || value < 0 || value > 65535) throw new RangeError('Address must be 0–65535'); };
export class PrimarySlots {
  #slots;
  #selection;
  constructor(slots, selection = 0) {
    if (!Array.isArray(slots) || slots.length !== 4 || slots.some(slot => slot !== null && (typeof slot?.read !== 'function' || typeof slot?.write !== 'function'))) throw new TypeError('Expected four slot devices or null');
    byte(selection, 'Slot selection'); this.#slots = slots.slice(); this.#selection = selection;
  }
  get selection() { return this.#selection; }
  select(value) { byte(value, 'Slot selection'); this.#selection = value; }
  read(location) { address(location); return this.#slots[(this.#selection >>> ((location >>> 14) * 2)) & 3]?.read(location) ?? 0xff; }
  write(location, value) { address(location); byte(value, 'Value'); this.#slots[(this.#selection >>> ((location >>> 14) * 2)) & 3]?.write(location, value); }
}
