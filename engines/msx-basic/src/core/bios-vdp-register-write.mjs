// MSX1 BIOS WRTVDP $057F–$0587: write the two VDP control bytes.
// Stops before EI; the shadow update and any interrupt are separate steps.
export function beginBiosVdpRegisterWrite(registers, vdp) {
  const s = { ...registers };
  if (s.pc !== 0x057f) throw new RangeError('Expected BIOS WRTVDP entry');
  vdp.write(0x99, s.bc >>> 8);
  s.a = (s.bc & 255) | 0x80;
  let bits = s.a, parity = 0;
  while (bits) { parity ^= bits & 1; bits >>>= 1; }
  s.f = (s.a & 0xa8) | (parity ? 0 : 4);
  vdp.write(0x99, s.a);
  s.iff1 = false;
  s.iff2 = false;
  s.pc = 0x0588;
  return s;
}
