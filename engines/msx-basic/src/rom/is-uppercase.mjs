// MSX BASIC 1.0 entry $64A8. Carry is clear for ASCII A–Z.
export function isUppercaseAscii(accumulator) {
  if (!Number.isInteger(accumulator) || accumulator < 0 || accumulator > 255) {
    throw new RangeError('Accumulator must be a byte');
  }

  const operand = accumulator < 0x41 ? 0x41 : 0x5b;
  const difference = accumulator - operand;
  const overflow = ((accumulator ^ operand) & (accumulator ^ difference) & 0x80) !== 0;
  let flags = (difference & 0x80) | (operand & 0x28)
    | (difference === 0 ? 0x40 : 0)
    | (((accumulator ^ operand ^ difference) & 0x10) ? 0x10 : 0)
    | (overflow ? 0x04 : 0) | 0x02 | (difference < 0 ? 0x01 : 0);

  if (accumulator >= 0x41) {
    const oldCarry = flags & 1;
    flags = (flags & 0xc4) | (accumulator & 0x28)
      | (oldCarry ? 0x10 : 0) | (oldCarry ? 0 : 1);
  }
  return { a: accumulator, f: flags };
}

// $64A7 loads A from (HL); it leaves HL and the referenced byte unchanged.
export function isUppercaseAsciiAt(memory, hl) {
  if (!Number.isInteger(hl) || hl < 0 || hl > 0xffff) {
    throw new RangeError('HL must be a word');
  }
  return isUppercaseAscii(memory.read(hl));
}
