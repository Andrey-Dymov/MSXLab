// BASIC $7C08–$7C15: parse a parenthesized byte argument with an inclusive maximum.
export function isByteArgumentWithinMaximum(value, maximum) {
  for (const byte of [value, maximum]) {
    if (!Number.isInteger(byte) || byte < 0 || byte > 255)
      throw new RangeError('Value and maximum must be bytes');
  }
  return value <= maximum;
}

export function stepBasicByteArgumentBound(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const pop = () => {
    const value = read(s.sp) | (read(s.sp + 1) << 8);
    s.sp = (s.sp + 2) & 0xffff; return value;
  };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  switch (s.pc) {
    case 0x7c08:
      push((s.a << 8) | s.f); call(0x0008, 0x7c0a); break;
    case 0x7c0b: call(0x521c, 0x7c0e); break;
    case 0x7c0e: {
      const af = pop(); s.a = af >>> 8;
      const maximum = s.a, operand = s.de & 0xff;
      const difference = maximum - operand, result = difference & 0xff;
      s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
        | ((maximum ^ operand ^ difference) & 0x10)
        | (((maximum ^ operand) & (maximum ^ result) & 0x80) ? 4 : 0)
        | 2 | (difference < 0 ? 1 : 0);
      if (s.f & 1) s.pc = 0x7c73; else call(0x0008, 0x7c13);
      break;
    }
    case 0x7c14: s.a = s.de & 0xff; s.pc = pop(); break;
    default: throw new RangeError('Unsupported BASIC bounded argument entry');
  }
  return s;
}
