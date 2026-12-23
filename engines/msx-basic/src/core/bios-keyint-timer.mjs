// PAL MSX1 BIOS IRQ after H.TIMI returns: $0C56–$0C72. Event callback
// $0EF1 and interrupt delivery/timing remain external boundaries.
export function stepBiosKeyInterruptTimer(memory, registers) {
  const s = {...registers};
  const read = p => memory.read(p & 0xffff);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 255); };
  const parity = v => { v ^= v >>> 4; v ^= v >>> 2; v ^= v >>> 1; return !(v & 1); };
  const logicFlags = (v, half = false) => (v & 0xa8) | (v === 0 ? 0x40 : 0) | (parity(v) ? 4 : 0) | (half ? 0x10 : 0);
  switch (s.pc) {
    case 0x0c56:
      s.iff1 = true; s.iff2 = true;
      memory.write(0xf3e7, s.a);
      s.a &= 0x20;
      s.f = logicFlags(s.a, true);
      s.hl = 0xfc6d;
      if (s.a) { push(0x0c62); s.pc = 0x0ef1; return s; }
      s.pc = 0x0c62;
      // fall through
    case 0x0c62:
      s.hl = ((read(0xfca2) | read(0xfca3) << 8) - 1) & 0xffff;
      s.a = (s.hl >>> 8) | (s.hl & 255);
      s.f = logicFlags(s.a);
      if (s.a) { s.pc = 0x0c73; return s; }
      s.hl = 0xfc7f; push(0x0c70); s.pc = 0x0ef1; return s;
    case 0x0c70:
      s.hl = read(0xfca0) | read(0xfca1) << 8;
      s.pc = 0x0c73;
      return s;
    default: throw new RangeError('Unsupported BIOS IRQ timer entry');
  }
}
