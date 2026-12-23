// BASIC $3186–$3192: promote both integer operands, then add as single.
// Conversions and the single-precision addition are separate ROM routines.
export function stepBasicIntegerOverflow(memory, registers) {
  const s = {...registers};
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const pop = () => { const value = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return value; };
  const call = (address, ret) => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, ret >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, ret); s.pc = address; };
  switch (s.pc) {
    case 0x3186: { const af=pop(); s.a=af>>>8; s.f=af&0xff; s.hl=pop(); call(0x2eb1,0x318b); break; }
    case 0x318b: call(0x2fcb,0x318e); break;
    case 0x318e: s.bc=pop(); s.de=pop(); s.pc=0x324e; break;
    default: throw new RangeError('Unsupported BASIC integer overflow entry');
  }
  return s;
}
