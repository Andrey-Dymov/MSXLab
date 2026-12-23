// BASIC $6B3B–$6B40 and $6B46–$6B49.
// Disk CLOSE hook H_NTFL and channel buffer reset are external boundaries.
export function stepBasicCloseChannelContinuation(memory, registers) {
  const s = {...registers};
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 0xff);
  };
  switch (s.pc) {
    case 0x6b3b: push(0x6b3e); s.pc = 0xfe62; break;
    case 0x6b3e: s.pc = 0x6e80; break;
    case 0x6b46: push(0x6b49); s.pc = 0x6cea; break;
    case 0x6b49: s.hl = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8); s.sp = (s.sp + 2) & 0xffff; s.pc = 0x6b4a; break;
    default: throw new RangeError('Unsupported BASIC channel close continuation');
  }
  return s;
}
