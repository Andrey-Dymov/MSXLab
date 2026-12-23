// MSX1 PAL BIOS KEYINT entry $0038/$0C3C–$0C4C. Caller must supply the
// CPU state *after* hardware IRQ acceptance and the already-pushed return PC.
// This saves both register banks, IX/IY and stops before hook H.KEYI ($FD9A).
// IRQ acceptance, pending interrupts, CPU timing and hook execution are external.
export function enterBiosKeyInterrupt(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff], ['af2', 0xffff], ['bc2', 0xffff], ['de2', 0xffff], ['hl2', 0xffff], ['ix', 0xffff], ['iy', 0xffff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x0038 && s.pc !== 0x0c3c) throw new RangeError('Expected BIOS KEYINT entry');
  const push = value => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 0xff); };
  push(s.hl);push(s.de);push(s.bc);push((s.a << 8) | s.f);
  [s.bc,s.bc2]=[s.bc2,s.bc];[s.de,s.de2]=[s.de2,s.de];[s.hl,s.hl2]=[s.hl2,s.hl];
  const af=(s.a << 8)|s.f;s.a=s.af2>>>8;s.f=s.af2&255;s.af2=af;
  push(s.hl);push(s.de);push(s.bc);push((s.a << 8)|s.f);push(s.iy);push(s.ix);
  push(0x0c4d);s.pc=0xfd9a;return s;
}
