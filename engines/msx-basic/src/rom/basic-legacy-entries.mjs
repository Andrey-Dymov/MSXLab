// Legacy BASIC entries $4EB3–$4EB7 and $64A4–$64A6 in MSX1 PAL.
// Line-number parsing ($4769) and the radix parser ($4EB8) remain boundaries.
export function isRadixPrefix(character) {
  return character === 0x26;
}

export function stepBasicLegacyEntry(memory, registers) {
  const s = {...registers};
  const read = address => memory.read(address & 0xffff);
  const pop = () => { const value = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return value; };
  if (s.pc === 0x4eb3) {
    const operand = 0x26, diff = s.a - operand, result = diff & 255;
    s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | ((s.a ^ operand ^ diff) & 0x10)
      | (((s.a ^ operand) & (s.a ^ result) & 0x80) ? 4 : 0)
      | 2 | (diff < 0 ? 1 : 0);
    s.pc = isRadixPrefix(s.a) ? 0x4eb8 : 0x4769;
    return s;
  }
  if (s.pc === 0x64a4) {
    const af = pop(); s.a = af >>> 8; s.f = af & 255;
    s.hl = pop(); s.pc = pop();
    return s;
  }
  throw new RangeError('Unsupported BASIC legacy entry');
}
