// BASIC ROM $7FB7: load PROCNM, test A and expand an empty device name.
export function normalizeEmptyDeviceName(a, b) {
  if (!Number.isInteger(a) || a < 0 || a > 255 || !Number.isInteger(b) || b < 0 || b > 255) {
    throw new RangeError('A and B must be bytes');
  }
  if (a === 0) {
    const next = (b + 1) & 0xff;
    const f = (next & 0xa8) | (next === 0 ? 0x40 : 0)
      | ((b & 0x0f) === 0x0f ? 0x10 : 0) | (b === 0x7f ? 0x04 : 0);
    return { a, b: next, de: 0xfd89, f };
  }
  let bits = a;
  let oddParity = 0;
  while (bits !== 0) {
    oddParity ^= bits & 1;
    bits >>>= 1;
  }
  const f = (a & 0xa8) | 0x10 | (oddParity ? 0 : 0x04);
  return { a, b, de: 0xfd89, f };
}
