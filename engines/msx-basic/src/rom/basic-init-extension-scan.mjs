// BASIC $7D75–$7DBD: identify extension ROM entry points by slot and page.
// Calls to RDSLT and CALSLT remain external slot/BIOS boundaries.
const EXPANSION_TABLE = 0xfcc1, SLOT_ATTRIBUTES = 0xfcc9;

export function stepBasicInitExtensionScan(memory, registers) {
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
  const logicFlags = value => {
    let parity = value; parity ^= parity >>> 4; parity ^= parity >>> 2; parity ^= parity >>> 1;
    return (value & 0xa8) | (value === 0 ? 0x40 : 0) | (!(parity & 1) ? 4 : 0);
  };
  const testEntryAndRotateB = () => {
    const before = s.a, sum = before + 0xff, result = sum & 0xff;
    s.f = (result & 0xa8) | (result === 0 ? 0x40 : 0)
      | ((before ^ 0xff ^ sum) & 0x10)
      | ((~(before ^ 0xff) & (before ^ result) & 0x80) ? 4 : 0)
      | (sum > 0xff ? 1 : 0);
    s.a = result;
    const b = s.bc >>> 8, carry = b & 1, next = (b >>> 1) | ((s.f & 1) << 7);
    s.bc = (next << 8) | (s.bc & 0xff); s.f = logicFlags(next) | carry;
  };
  switch (s.pc) {
    case 0x7d75:
      s.iff1 = false; s.iff2 = false; s.bc &= 0xff00;
      s.de = EXPANSION_TABLE; s.hl = SLOT_ATTRIBUTES; s.pc = 0x7d7e; break;
    case 0x7d7e:
      s.a = read(s.de) | (s.bc & 0xff); s.f = logicFlags(s.a);
      s.bc = (s.bc & 0xff00) | s.a; push(s.de); s.pc = 0x7d82; break;
    case 0x7d82:
      s.hl = (s.hl + 1) & 0xffff; push(s.hl); s.hl = 0x4000;
      call(0x7e1a, 0x7d8a); break;
    case 0x7d87: call(0x7e1a, 0x7d8a); break;
    case 0x7d8a:
      push(s.hl); s.hl = 0x4241; call(0x0020, 0x7d8f); break;
    case 0x7d8f:
      s.hl = pop(); s.bc &= 0xff;
      if (!(s.f & 0x40)) s.pc = 0x7dbe; else call(0x7e1a, 0x7d97);
      break;
    case 0x7d97:
      push(s.hl); push(s.bc); push(s.de); s.ix = pop();
      s.a = s.bc & 0xff; push((s.a << 8) | s.f); s.iy = pop();
      if (!(s.f & 0x40)) call(0x001c, 0x7da3); else s.pc = 0x7da3;
      break;
    case 0x7da3:
      s.bc = pop(); s.hl = pop(); call(0x7e1a, 0x7da8); break;
    case 0x7da8: testEntryAndRotateB(); call(0x7e1a, 0x7daf); break;
    case 0x7daf: testEntryAndRotateB(); call(0x7e1a, 0x7db6); break;
    case 0x7db6: {
      testEntryAndRotateB(); s.de = 0xfff8;
      const old = s.hl, sum = old + s.de; s.hl = sum & 0xffff;
      s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28)
        | (((old & 0xfff) + (s.de & 0xfff) > 0xfff) ? 0x10 : 0)
        | (sum > 0xffff ? 1 : 0);
      s.pc = 0x7dbe; break;
    }
    default: throw new RangeError('Unsupported BASIC extension scan entry');
  }
  return s;
}
