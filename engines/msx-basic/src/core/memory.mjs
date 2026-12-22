const ADDRESS_SPACE_SIZE = 0x10000;

function requireIntegerInRange(value, min, max, label) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${label} must be an integer from ${min} to ${max}`);
  }
}

/** A flat, writable 64 KiB address space for developing BASIC routines. */
export class Memory {
  #bytes = new Uint8Array(ADDRESS_SPACE_SIZE);
  #namedBytes = Object.create(null);

  read(address) {
    requireIntegerInRange(address, 0, 0xffff, 'Address');
    return this.#bytes[address];
  }

  write(address, value) {
    requireIntegerInRange(address, 0, 0xffff, 'Address');
    requireIntegerInRange(value, 0, 0xff, 'Value');
    this.#bytes[address] = value;
  }

  /** Define a named alias of an existing address. */
  defineByte(name, address) {
    if (typeof name !== 'string' || name.length === 0 || Object.hasOwn(this.#namedBytes, name)) {
      throw new TypeError('Name must be a new nonempty string');
    }
    requireIntegerInRange(address, 0, 0xffff, 'Address');
    Object.defineProperty(this.#namedBytes, name, {
      enumerable: true,
      get: () => this.read(address),
      set: value => this.write(address, value),
    });
  }

  get namedBytes() {
    return this.#namedBytes;
  }

  /** Return a live view backed by the same memory as read and write. */
  buffer(address, length) {
    requireIntegerInRange(address, 0, 0xffff, 'Address');
    requireIntegerInRange(length, 0, ADDRESS_SPACE_SIZE - address, 'Length');
    return this.#bytes.subarray(address, address + length);
  }
}
