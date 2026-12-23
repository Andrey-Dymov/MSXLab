// BASIC INP, KBUF statement separator, and LET continuation.
// Address evaluation and the byte-to-DAC conversion are separate boundaries.
export function stepBasicSmallEntries(memory, registers, io = {}) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 255);
  const pop = () => { const result = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return result; };
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, value); };
  const parity = value => { let x = value; x ^= x >>> 4; x ^= x >>> 2; x ^= x >>> 1; return !(x & 1); };
  switch (s.pc) {
    case 0x4001: push(0x4004); s.pc = 0x5439; break;
    case 0x4004: s.bc = s.hl; s.pc = 0x4006; // fall through
    case 0x4006: {
      if (!io.input) return s;
      const value = io.input(s.bc);
      if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Port input must be a byte');
      s.a = value; s.f = (s.f & 1) | (value & 0xa8) | (value === 0 ? 0x40 : 0) | (parity(value) ? 4 : 0);
      s.pc = 0x4fcf; break;
    }
    case 0x44de: s.a = 0x3a; s.pc = 0x44e0; break;
    case 0x487b: {
      const af = pop(), before = af >>> 8, sum = before + 3, value = sum & 255;
      s.a = value; s.f = (value & 0xa8) | (value === 0 ? 0x40 : 0) | (((before & 15) + 3 > 15) ? 0x10 : 0) | ((~(before ^ 3) & (before ^ value) & 0x80) ? 4 : 0) | (sum > 255 ? 1 : 0);
      s.pc = 0x4892; break;
    }
    default: throw new RangeError('Unsupported BASIC small entry');
  }
  return s;
}
