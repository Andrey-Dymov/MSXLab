// BASIC $479E–$47CE: RUN dispatch and GOSUB return-frame construction.
const CURRENT_LINE = 0xf41c;

export function stepBasicRunGosubStart(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const word = address => read(address) | (read(address + 1) << 8);
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const pop = () => { const value = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return value; };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const compare = operand => {
    const before = s.a, difference = before - operand, result = difference & 0xff;
    s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ difference) & 0x10)
      | (((before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | 2 | (difference < 0 ? 1 : 0);
  };
  switch (s.pc) {
    case 0x479e:
      if (s.f & 0x40) { s.pc = 0x629a; break; }
      compare(0x0e); if (s.f & 0x40) { s.pc = 0x47aa; break; }
      compare(0x0d); s.pc = (s.f & 0x40) ? 0x47aa : 0x6b5b; break;
    case 0x47aa: call(0x62a1, 0x47ad); break;
    case 0x47ad: s.bc = 0x4601; s.pc = 0x47e7; break;
    case 0x47b2: s.bc = (s.bc & 0xff00) | 3; call(0x625e, 0x47b7); break;
    case 0x47b7: call(0x4769, 0x47ba); break;
    case 0x47ba: {
      s.bc = pop(); push(s.hl); push(s.hl); s.hl = word(CURRENT_LINE);
      const top = word(s.sp); write(s.sp, s.hl); write(s.sp + 1, s.hl >>> 8); s.hl = top;
      s.bc = 0; push(s.bc); s.bc = 0x4601; s.a = 0x8d;
      push((s.a << 8) | s.f); s.sp = (s.sp + 1) & 0xffff; push(s.bc);
      s.pc = 0x47eb; break;
    }
    default: throw new RangeError('Unsupported BASIC RUN/GOSUB entry');
  }
  return s;
}
