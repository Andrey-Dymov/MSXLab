// BASIC ROM $59B4–$59BB: shift DE right by one with OR A and two RRA instructions.
export function shiftDeRight(de) {
  if (!Number.isInteger(de) || de < 0 || de > 0xffff) throw new RangeError('DE must be a word');
  const high = de >>> 8;
  const shifted = de >>> 1;
  const a = shifted & 0xff;
  let parity = 0;
  for (let bits = high; bits; bits >>>= 1) parity ^= bits & 1;
  const f = (high & 0x80) | (high === 0 ? 0x40 : 0)
    | (parity ? 0 : 0x04) | (a & 0x28) | (de & 1);
  return { de: shifted, a, f };
}
