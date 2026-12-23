// BASIC $6D55–$6D78: select and validate the redirected input/output channel.
// Channel parsing, syntax matching and redirection remain external boundaries.
export function acceptsRedirectedChannelMode(actualMode, requestedMode) {
  return actualMode === requestedMode || actualMode === 4 || (actualMode === 8 && requestedMode === 2);
}

export function stepBasicChannelRedirection(memory, registers) {
  const s = {...registers};
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, value); };
  const pop = () => { const result = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return result; };
  const call = (address, ret) => { push(ret); s.pc = address; };
  const cp = operand => { const before = s.a, difference = before - operand, result = difference & 0xff;
    s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ difference) & 0x10)
      | (((before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | 2 | (difference < 0 ? 1 : 0); };
  switch (s.pc) {
    case 0x6d55:
      s.bc = (s.bc & 0xff00) | 1; cp(0x23);
      if (s.f & 0x40) s.pc = 0x6d5a; else s.pc = pop();
      break;
    case 0x6d5a: push(s.bc); call(0x521b, 0x6d5e); break;
    case 0x6d5e: call(0x0008, 0x6d5f); break;
    case 0x6d60: s.a = s.de & 0xff; push(s.hl); call(0x6aaa, 0x6d65); break;
    case 0x6d65: {
      s.a = read(s.hl); s.hl = pop(); s.bc = pop();
      cp(s.bc & 0xff);
      if (s.f & 0x40) { s.pc = 0x6d79; break; }
      cp(4); if (s.f & 0x40) { s.pc = 0x6d79; break; }
      cp(8); if (!(s.f & 0x40)) { s.pc = 0x6d76; break; }
      s.a = s.bc & 0xff; cp(2); s.pc = 0x6d76; break;
    }
    case 0x6d76: s.pc = (s.f & 0x40) ? 0x6d79 : 0x6e7d; break;
    default: throw new RangeError('Unsupported BASIC channel redirection entry');
  }
  return s;
}
