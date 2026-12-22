// MSX BASIC 1.0, ROM entry $4EAA. Flags follow the Z80, including bits 3 and 5.
export function uppercaseAscii(accumulator) {
  if (!Number.isInteger(accumulator) || accumulator < 0 || accumulator > 255) {
    throw new RangeError('Accumulator must be a byte');
  }

  const compare = (value, operand) => {
    const result = value - operand;
    const signedOverflow = ((value ^ operand) & (value ^ result) & 0x80) !== 0;
    return (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | (((value ^ operand ^ result) & 0x10) ? 0x10 : 0)
      | (signedOverflow ? 0x04 : 0) | 0x02 | (result < 0 ? 0x01 : 0);
  };

  if (accumulator < 0x61) return { a: accumulator, f: compare(accumulator, 0x61) };
  if (accumulator >= 0x7b) return { a: accumulator, f: compare(accumulator, 0x7b) };

  const a = accumulator & 0x5f;
  let bits = a;
  let parity = 0;
  while (bits) {
    parity ^= bits & 1;
    bits >>>= 1;
  }
  const f = (a & 0xa8) | (a === 0 ? 0x40 : 0) | 0x10 | (parity === 0 ? 0x04 : 0);
  return { a, f };
}

// $4EA9 reads (HL) before entering $4EAA; HL and memory are unchanged.
export function uppercaseAsciiAt(memory, hl) {
  if (!Number.isInteger(hl) || hl < 0 || hl > 0xffff) throw new RangeError('HL must be a word');
  return uppercaseAscii(memory.read(hl));
}
