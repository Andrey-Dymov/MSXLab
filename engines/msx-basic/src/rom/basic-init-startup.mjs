// BASIC $7CCF–$7D13: initial program, BIOS startup and banner sequence.
const BOTTOM = 0xfc48, PROGRAM_TEXT = 0xf676, CURSOR_POSITION = 0xf3dc;

export function stepBasicInitStartup(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const word = address => read(address) | (read(address + 1) << 8);
  const writeWord = (address, value) => { write(address, value); write(address + 1, value >>> 8); };
  const call = (address, returnAddress) => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, returnAddress >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, returnAddress);
    s.pc = address;
  };
  const logicFlags = value => {
    let parity = value; parity ^= parity >>> 4; parity ^= parity >>> 2; parity ^= parity >>> 1;
    return (value & 0xa8) | (value === 0 ? 0x40 : 0) | (!(parity & 1) ? 4 : 0);
  };
  switch (s.pc) {
    case 0x7ccf: call(0x62e5, 0x7cd2); break;
    case 0x7cd2:
      s.hl = word(BOTTOM); s.a = 0; s.f = 0x44; write(s.hl, s.a);
      s.hl = (s.hl + 1) & 0xffff; writeWord(PROGRAM_TEXT, s.hl);
      call(0x6287, 0x7cde); break;
    case 0x7cde: call(0x003b, 0x7ce1); break;
    case 0x7ce1: call(0x006f, 0x7ce4); break;
    case 0x7ce4: call(0x0069, 0x7ce7); break;
    case 0x7ce7:
      s.hl = 0x0a0b; writeWord(CURSOR_POSITION, s.hl); s.hl = 0x7ed8;
      call(0x6678, 0x7cf3); break;
    case 0x7cf3:
      s.hl = 0x0a0c; writeWord(CURSOR_POSITION, s.hl); s.hl = 0x7ee4;
      call(0x6678, 0x7cff); break;
    case 0x7cff:
      s.hl = 0x020e; writeWord(CURSOR_POSITION, s.hl); s.hl = 0x7efd;
      call(0x6678, 0x7d0b); break;
    case 0x7d0b: s.bc = 0x0600 | (s.bc & 0xff); s.pc = 0x7d0d; break;
    // One iteration keeps the original startup delay observable and interruptible.
    case 0x7d0d:
      s.hl = (s.hl - 1) & 0xffff; s.a = (s.hl & 0xff) | (s.hl >>> 8); s.f = logicFlags(s.a);
      if (!s.a) s.bc = (((s.bc >>> 8) - 1) & 0xff) << 8 | (s.bc & 0xff);
      s.pc = !s.a && !(s.bc >>> 8) ? 0x7d14 : 0x7d0d;
      break;
    default: throw new RangeError('Unsupported BASIC startup initialization entry');
  }
  return s;
}
