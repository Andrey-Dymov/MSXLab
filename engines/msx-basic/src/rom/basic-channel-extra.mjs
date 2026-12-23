// BASIC $6A9E–$6AA9 channel argument preparation, $6BDA–$6BE6
// channel-device lookup, and $6CEA–$6CF2 channel buffer clearing setup.
// Character/number parsing, buffer address lookup and clearing are boundaries.
export function channelDeviceAddress(channelAddress) {
  return (channelAddress + 4) & 0xffff;
}

export function stepBasicChannelExtra(memory, registers) {
  const s = {...registers};
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const word = address => read(address) | read(address + 1) << 8;
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, value); };
  const pop = () => { const result = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return result; };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const compare = operand => { const a = s.a, d = a - operand, value = d & 255; s.f = (value & 128) | (operand & 40) | (value === 0 ? 64 : 0) | ((a ^ operand ^ d) & 16) | (((a ^ operand) & (a ^ value) & 128) ? 4 : 0) | 2 | (d < 0 ? 1 : 0); };
  switch (s.pc) {
    case 0x6a9e: s.hl = (s.hl - 1) & 0xffff; call(0x0010, 0x6aa0); break;
    case 0x6aa0: compare(0x23); if (s.f & 0x40) call(0x4666, 0x6aa5); else s.pc = 0x6aa5; break;
    case 0x6aa5: call(0x521c, 0x6aa8); break;
    case 0x6aa8: { const top = word(s.sp); write(s.sp, s.hl); write(s.sp + 1, s.hl >>> 8); s.hl = top; push(s.hl); s.pc = 0x6aaa; break; }
    case 0x6bda: {
      push(s.hl); push(s.de); const address = word(0xf864); s.hl = address; s.de = 4;
      const sum = address + 4; s.hl = channelDeviceAddress(address);
      s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28) | (((address & 0xfff) + 4 > 0xfff) ? 0x10 : 0) | (sum > 65535 ? 1 : 0);
      s.a = read(s.hl); s.de = pop(); s.hl = pop(); s.pc = pop(); break;
    }
    case 0x6cea: call(0x6cfb, 0x6ced); break;
    case 0x6ced: push(s.hl); s.bc &= 0xff; call(0x6cf5, 0x6cf3); break;
    default: throw new RangeError('Unsupported BASIC channel helper entry');
  }
  return s;
}
