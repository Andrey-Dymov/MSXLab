// BASIC $7A48–$7A83: SPRITE$ pattern assignment, up to VRAM BIOS calls.
const SCREEN_MODE = 0xfcaf;

export function stepBasicSpritePatternStatement(memory, registers) {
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
  const compare = operand => {
    const before = s.a, difference = before - operand, result = difference & 0xff;
    s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ difference) & 0x10)
      | (((before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | 2 | (difference < 0 ? 1 : 0);
  };
  const andFlags = value => {
    let parity = value; parity ^= parity >>> 4; parity ^= parity >>> 2; parity ^= parity >>> 1;
    return (value & 0xa8) | (value === 0 ? 0x40 : 0) | 0x10 | (!(parity & 1) ? 4 : 0);
  };
  switch (s.pc) {
    case 0x7a48:
      compare(0x24);
      if (!(s.f & 0x40)) { s.pc = 0x77ab; break; }
      s.a = read(SCREEN_MODE); s.f = andFlags(s.a);
      if (!s.a) { s.pc = 0x475a; break; }
      call(0x7aa0, 0x7a57); break;
    case 0x7a57: push(s.de); call(0x4c5f, 0x7a5b); break;
    case 0x7a5b: {
      const top = read(s.sp) | (read(s.sp + 1) << 8);
      write(s.sp, s.hl); write(s.sp + 1, s.hl >>> 8); s.hl = top;
      push(s.hl); call(0x67d0, 0x7a60); break;
    }
    case 0x7a60:
      s.hl = (s.hl + 1) & 0xffff; s.de = (s.de & 0xff00) | read(s.hl);
      s.hl = (s.hl + 1) & 0xffff; s.de = (read(s.hl) << 8) | (s.de & 0xff);
      call(0x008a, 0x7a67); break;
    case 0x7a67: {
      s.bc = s.a; s.hl = (s.hl - 2) & 0xffff;
      const old = s.a; s.a = (old - 1) & 0xff;
      s.f = (s.f & 1) | (s.a & 0xa8) | (s.a === 0 ? 0x40 : 0)
        | ((old & 15) === 0 ? 0x10 : 0) | (old === 0x80 ? 4 : 0) | 2;
      const length = read(s.hl); compare(length); s.a = length;
      if (s.f & 1) { s.pc = 0x7a7d; break; }
      s.hl = pop(); push(s.hl); push((s.a << 8) | s.f);
      s.a = 0; s.f = 0x44; call(0x0056, 0x7a78); break;
    }
    case 0x7a78: {
      const af = pop(); s.a = af >>> 8; s.f = andFlags(s.a);
      s.bc = s.a; s.pc = 0x7a7d; break;
    }
    case 0x7a7d:
      [s.de, s.hl] = [s.hl, s.de]; s.de = pop();
      if (!(s.f & 0x40)) call(0x005c, 0x7a82); else s.pc = 0x7a82;
      break;
    case 0x7a82: s.hl = pop(); s.pc = pop(); break;
    default: throw new RangeError('Unsupported BASIC SPRITE$ statement entry');
  }
  return s;
}
