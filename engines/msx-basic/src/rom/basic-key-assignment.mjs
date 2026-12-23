// BASIC $78D7–$78FF: assign a function-key string and refresh its display.
export function stepBasicKeyAssignment(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const pop = () => {
    const value = read(s.sp) | (read(s.sp + 1) << 8);
    s.sp = (s.sp + 2) & 0xffff;
    return value;
  };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const andFlags = value => {
    let parity = value; parity ^= parity >>> 4; parity ^= parity >>> 2; parity ^= parity >>> 1;
    return (value & 0xa8) | (value === 0 ? 0x40 : 0) | 0x10 | (!(parity & 1) ? 4 : 0);
  };
  const decrementC = () => {
    const old = s.bc & 0xff, value = (old - 1) & 0xff;
    s.bc = (s.bc & 0xff00) | value;
    s.f = (s.f & 1) | (value & 0xa8) | (value === 0 ? 0x40 : 0)
      | ((old & 15) === 0 ? 0x10 : 0) | (old === 0x80 ? 4 : 0) | 2;
  };
  switch (s.pc) {
    case 0x78d7: push(s.hl); call(0x67d0, 0x78db); break;
    case 0x78db: {
      s.bc = (read(s.hl) << 8) | (s.bc & 0xff);
      s.hl = (s.hl + 1) & 0xffff; s.de = (s.de & 0xff00) | read(s.hl);
      s.hl = (s.hl + 1) & 0xffff; s.de = (read(s.hl) << 8) | (s.de & 0xff);
      s.hl = pop();
      const saved = read(s.sp) | (read(s.sp + 1) << 8);
      write(s.sp, s.hl); write(s.sp + 1, s.hl >>> 8); s.hl = saved;
      s.bc = (s.bc & 0xff00) | 15;
      s.a = s.bc >>> 8; s.f = andFlags(s.a);
      s.pc = s.a ? 0x78e8 : 0x78f5; break;
    }
    case 0x78e8:
      s.a = read(s.de); s.f = andFlags(s.a);
      if (!s.a) { s.pc = 0x475a; break; }
      write(s.hl, s.a); s.de = (s.de + 1) & 0xffff; s.hl = (s.hl + 1) & 0xffff;
      decrementC();
      if (s.f & 0x40) { s.pc = 0x78fa; break; }
      s.bc = (((s.bc >>> 8) - 1) & 0xff) << 8 | (s.bc & 0xff);
      s.pc = (s.bc >>> 8) ? 0x78e8 : 0x78f5;
      break;
    case 0x78f5:
      write(s.hl, s.bc >>> 8); s.hl = (s.hl + 1) & 0xffff; decrementC();
      s.pc = (s.f & 0x40) ? 0x78fa : 0x78f5; break;
    case 0x78fa: write(s.hl, s.bc); call(0x00c9, 0x78fe); break;
    case 0x78fe: s.hl = pop(); s.pc = pop(); break;
    default: throw new RangeError('Unsupported BASIC KEY assignment entry');
  }
  return s;
}
