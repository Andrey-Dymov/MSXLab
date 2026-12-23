// BASIC $7AF9–$7B36: PUT SPRITE colour and pattern arguments.
export function stepBasicPutSpriteTail(memory, registers) {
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
  const exchangeStack = () => {
    const old = read(s.sp) | (read(s.sp + 1) << 8);
    write(s.sp, s.hl); write(s.sp + 1, s.hl >>> 8); s.hl = old;
  };
  const compare = operand => {
    const before = s.a, difference = before - operand, result = difference & 0xff;
    s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ difference) & 0x10)
      | (((before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | 2 | (difference < 0 ? 1 : 0);
  };
  const logicFlags = value => {
    let parity = value; parity ^= parity >>> 4; parity ^= parity >>> 2; parity ^= parity >>> 1;
    return (value & 0xa8) | (value === 0 ? 0x40 : 0) | (!(parity & 1) ? 4 : 0);
  };
  const doubleA = () => {
    const before = s.a, sum = before + before, result = sum & 0xff;
    s.f = (result & 0xa8) | (result === 0 ? 0x40 : 0)
      | ((before ^ before ^ sum) & 0x10)
      | ((~(before ^ before) & (before ^ result) & 0x80) ? 4 : 0)
      | (sum > 0xff ? 1 : 0);
    s.a = result;
  };
  switch (s.pc) {
    case 0x7af9: call(0x0008, 0x7afa); break;
    case 0x7afb:
      compare(0x2c);
      if (s.f & 0x40) s.pc = 0x7b1d; else call(0x521c, 0x7b02);
      break;
    case 0x7b02:
      compare(16);
      if (!(s.f & 1)) { s.pc = 0x475a; break; }
      exchangeStack(); s.hl = (s.hl + 3) & 0xffff;
      call(0x004a, 0x7b0e); break;
    case 0x7b0e:
      s.a &= 0x80; s.f = logicFlags(s.a) | 0x10;
      s.a |= s.de & 0xff; s.f = logicFlags(s.a);
      call(0x004d, 0x7b14); break;
    case 0x7b14:
      s.hl = (s.hl - 3) & 0xffff; exchangeStack(); s.hl = (s.hl - 1) & 0xffff;
      call(0x0010, 0x7b1a); break;
    case 0x7b1a:
      s.bc = pop();
      if (s.f & 0x40) s.pc = pop(); else { push(s.bc); s.pc = 0x7b1d; }
      break;
    case 0x7b1d: call(0x0008, 0x7b1e); break;
    case 0x7b1f: call(0x521c, 0x7b22); break;
    case 0x7b22: call(0x008a, 0x7b25); break;
    case 0x7b25:
      s.a = s.de & 0xff;
      if (!(s.f & 1)) { s.pc = 0x7b2f; break; }
      compare(64);
      if (!(s.f & 1)) { s.pc = 0x475a; break; }
      doubleA(); doubleA(); s.pc = 0x7b2f; break;
    case 0x7b2f:
      exchangeStack(); s.hl = (s.hl + 2) & 0xffff; call(0x004d, 0x7b35); break;
    case 0x7b35: s.hl = pop(); s.pc = pop(); break;
    default: throw new RangeError('Unsupported BASIC PUT SPRITE tail entry');
  }
  return s;
}
