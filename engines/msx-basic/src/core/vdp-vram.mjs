// Limited TMS9918-style data/control ports for the checked MSX1 WebMSX model.
// Models VRAM, pointer, registers and status-0 latches. Producers of vertical
// interrupts and sprite results remain external; no rendering or timing.
const requireByte = value => { if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('VDP value must be a byte'); };
const requireAddress = address => { if (!Number.isInteger(address) || address < 0 || address >= 0x4000) throw new RangeError('VRAM address must be 0–16383'); };
export class VdpVram {
  #vram = new Uint8Array(0x4000);
  #registers = new Uint8Array(8);
  #pointer = 0;
  #first = null;
  #preRead = 0;
  #verticalInterrupt = false;
  #spriteCollision = false;
  #invalidSprite = -1;
  #maxSprite = 0;
  get state() { return { pointer:this.#pointer, first:this.#first, preRead:this.#preRead, registers:Array.from(this.#registers) }; }
  get irqPending() { return this.#verticalInterrupt && !!(this.#registers[1] & 0x20); }
  signalVerticalInterrupt() { this.#verticalInterrupt = true; }
  signalSpriteCollision() { this.#spriteCollision = true; }
  setSpriteScanResult(maxSprite, invalidSprite = -1) {
    if (!Number.isInteger(maxSprite) || maxSprite < 0 || maxSprite > 31 || !Number.isInteger(invalidSprite) || invalidSprite < -1 || invalidSprite > 31) throw new RangeError('Sprite index must be 0–31');
    this.#maxSprite = maxSprite;
    this.#invalidSprite = invalidSprite;
  }
  get vram() { return this.#vram.slice(); }
  readVram(address) { requireAddress(address); return this.#vram[address]; }
  writeVram(address, value) { requireAddress(address); requireByte(value); this.#vram[address] = value; }
  writeRegister(index, value) {
    if (!Number.isInteger(index) || index < 0 || index > 7) throw new RangeError('VDP register must be 0–7');
    requireByte(value); this.#registers[index] = value;
  }
  write(port, value) {
    requireByte(value);
    if (port === 0x98) {
      this.#first = null;
      this.#vram[this.#pointer] = this.#preRead = value;
      this.#pointer = (this.#pointer + 1) & 0x3fff;
      return;
    }
    if (port !== 0x99) throw new RangeError('Unsupported VDP output port');
    if (this.#first === null) {
      this.#first = value;
      this.#pointer = (this.#pointer & 0x3f00) | value;
      return;
    }
    this.#pointer = ((value & 0x3f) << 8) | this.#first;
    if (value & 0x80) this.writeRegister(value & 7, this.#first);
    else if (!(value & 0x40)) {
      this.#preRead = this.#vram[this.#pointer];
      this.#pointer = (this.#pointer + 1) & 0x3fff;
    }
    this.#first = null;
  }
  read(port) {
    if (port === 0x99) {
      this.#first = null;
      const status = (this.#verticalInterrupt ? 0x80 : 0) | (this.#spriteCollision ? 0x20 : 0) | (this.#invalidSprite >= 0 ? 0x40 | this.#invalidSprite : this.#maxSprite);
      this.#verticalInterrupt = this.#spriteCollision = false;
      this.#invalidSprite = -1;
      this.#maxSprite = 0;
      return status;
    }
    if (port !== 0x98) throw new RangeError('Unsupported VDP input port');
    this.#first = null;
    const result = this.#preRead;
    this.#preRead = this.#vram[this.#pointer];
    this.#pointer = (this.#pointer + 1) & 0x3fff;
    return result;
  }
}
