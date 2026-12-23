// ROM $3221–$322A: two's-complement negation of a raw 16-bit word.
// This entry wraps $8000; the caller at $322B handles conversion separately.
export function negateIntegerWord(value) {
  if (!Number.isInteger(value) || value < 0 || value > 0xffff)
    throw new RangeError('value must be a 16-bit word');
  const low = value & 0xff;
  const high = value >>> 8;
  const borrow = low === 0 ? 0 : 1;
  const difference = -high - borrow;
  const resultHigh = difference & 0xff;
  const result = (resultHigh << 8) | ((-low) & 0xff);
  // Flags are those of the final SBC A,H, including undocumented bits 3 and 5.
  const flags = (resultHigh & 0xa8) | (resultHigh === 0 ? 0x40 : 0)
    | ((high ^ difference) & 0x10)
    | (((high & resultHigh) & 0x80) ? 4 : 0)
    | 2 | (difference < 0 ? 1 : 0);
  return { value: result, flags };
}
