// BASIC OUT and WAIT $4016–$4038. The caller supplies real port I/O;
// argument evaluation, character parsing and CKCNTC remain boundaries.
export function waitPortSatisfied(input, xorMask, andMask) {
  return ((input ^ xorMask) & andMask & 0xff) !== 0;
}

export function stepBasicOutWait(memory, registers, io = {}) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, value); };
  const pop = () => { const value = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return value; };
  const call = (address, ret) => { push(ret); s.pc = address; };
  const flagsAnd = value => { let p = value; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; return (value & 0xa8) | (value === 0 ? 0x40 : 0) | 0x10 | (!(p & 1) ? 4 : 0); };
  switch (s.pc) {
    case 0x4016: call(0x400b, 0x4019); break;
    case 0x4019:
      if (!io.output) return s;
      io.output(s.bc, s.a); s.pc = pop(); break;
    case 0x401c: call(0x400b, 0x401f); break;
    case 0x401f:
      push(s.bc); push((s.a << 8) | s.f); s.de &= 0xff00; s.hl = (s.hl - 1) & 0xffff; call(0x0010, 0x4025); break;
    case 0x4025:
      if (s.f & 0x40) s.pc = 0x402c;
      else call(0x0008, 0x4028);
      break;
    case 0x4029: call(0x521c, 0x402c); break;
    case 0x402c: {
      const af = pop(); s.a = af >>> 8; s.f = af & 0xff; s.de = (s.a << 8) | (s.de & 0xff); s.bc = pop(); s.pc = 0x402f; break;
    }
    case 0x402f: call(0x00bd, 0x4032); break;
    case 0x4032: {
      if (!io.input) return s;
      const value = io.input(s.bc);
      if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Port input must be a byte');
      s.a = (value ^ (s.de & 0xff)) & (s.de >>> 8); s.f = flagsAnd(s.a);
      s.pc = waitPortSatisfied(value, s.de & 0xff, s.de >>> 8) ? pop() : 0x402f; break;
    }
    default: throw new RangeError('Unsupported BASIC OUT/WAIT entry');
  }
  return s;
}
