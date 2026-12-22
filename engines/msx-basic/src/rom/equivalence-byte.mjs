// MSX BASIC 1.0 entry $4FB3, the high-byte step of integer EQV.
// Inputs H and D are preserved. The returned flags are those of XOR followed by CPL.
export function equivalenceByte(h, d) {
  for (const [name, value] of [['H', h], ['D', d]]) {
    if (!Number.isInteger(value) || value < 0 || value > 0xff) {
      throw new RangeError(`${name} must be a byte`);
    }
  }

  const xor = h ^ d;
  const a = xor ^ 0xff;
  let bits = xor;
  let parity = 0;
  while (bits !== 0) {
    parity ^= bits & 1;
    bits >>>= 1;
  }
  const f = (xor & 0x80) | (xor === 0 ? 0x40 : 0)
    | (a & 0x28) | 0x12 | (parity === 0 ? 0x04 : 0);
  return { a, f };
}
