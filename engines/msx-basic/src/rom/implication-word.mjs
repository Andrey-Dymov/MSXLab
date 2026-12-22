// ROM $4FB7, the bitwise core of the integer IMP operator.
// It returns the new accumulator, flags, and low byte of HL.
export function implicationWord(h, l, d, e) {
  for (const [name, value] of [['H', h], ['L', l], ['D', d], ['E', e]]) {
    if (!Number.isInteger(value) || value < 0 || value > 0xff) {
      throw new RangeError(`${name} must be a byte`);
    }
  }

  const low = (~((~l & 0xff) & e)) & 0xff;
  const intermediate = (~h & 0xff) & d;
  const a = (~intermediate) & 0xff;
  let bits = intermediate;
  let parity = 0;
  while (bits !== 0) {
    parity ^= bits & 1;
    bits >>>= 1;
  }
  const f = (intermediate & 0x80) | (intermediate === 0 ? 0x40 : 0)
    | (a & 0x28) | 0x12 | (parity === 0 ? 0x04 : 0);
  return { a, l: low, f };
}
