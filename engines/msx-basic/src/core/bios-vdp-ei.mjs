// BIOS WRTVDP $0588–$0589: EI followed by PUSH HL. The Z80 does not
// accept a maskable interrupt until after the instruction following EI.
// Return at $058A so the caller can deliver any pending IRQ before continuing.
export function enterBiosVdpInterruptBoundary(memory, registers) {
  const s = { ...registers };
  if (s.pc !== 0x0588) throw new RangeError('Expected BIOS WRTVDP EI');
  s.iff1 = true;
  s.iff2 = true;
  s.sp = (s.sp - 1) & 0xffff;
  memory.write(s.sp, (s.hl >>> 8) & 255);
  s.sp = (s.sp - 1) & 0xffff;
  memory.write(s.sp, s.hl & 255);
  s.pc = 0x058a;
  return s;
}
