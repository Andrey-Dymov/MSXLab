// BASIC $77A5–$77D3: STOP, SPRITE, INTERVAL and STRIG trap dispatch.
export function stepBasicTrapStatements(memory, registers) {
  const s = { ...registers };
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const addHL = value => {
    const old = s.hl, sum = old + value;
    s.hl = sum & 0xffff;
    s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28)
      | (((old & 0xfff) + (value & 0xfff) > 0xfff) ? 0x10 : 0)
      | (sum > 0xffff ? 1 : 0);
  };
  switch (s.pc) {
    case 0x77a5: push(s.hl); s.hl = 0xfc6a; s.pc = 0x77cf; break;
    case 0x77ab: push(s.hl); s.hl = 0xfc6d; s.pc = 0x77cf; break;
    // SYNCHR consumes the byte at its return address before returning.
    case 0x77b1: case 0x77b3: case 0x77b5: case 0x77b7:
      call(0x0008, s.pc + 1); break;
    case 0x77b9: push(s.hl); s.hl = 0xfc7f; s.pc = 0x77cf; break;
    case 0x77bf: s.a = 4; call(0x7c08, 0x77c4); break;
    case 0x77c4: s.hl = (s.hl - 1) & 0xffff; call(0x0010, 0x77c6); break;
    case 0x77c6:
      push(s.hl); s.de &= 0xff; s.hl = 0xfc70;
      addHL(s.de); addHL(s.de); addHL(s.de); s.pc = 0x77cf; break;
    case 0x77cf: call(0x77fe, 0x77d2); break;
    case 0x77d2: s.pc = 0x77e2; break;
    default: throw new RangeError('Unsupported BASIC trap statement entry');
  }
  return s;
}
