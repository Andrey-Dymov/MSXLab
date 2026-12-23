// MSX1 PAL BIOS $0D02–$0D11: restore the state saved by KEYINT and RET.
// This models the architectural state after RET, including EI's deferred
// enable; it does not schedule another pending interrupt or model timing.
export function returnBiosKeyInterrupt(memory, registers) {
  const s = { ...registers };
  if (s.pc !== 0x0d02) throw new RangeError('Expected KEYINT return');
  const pop = () => { const lo = memory.read(s.sp); s.sp = (s.sp + 1) & 0xffff; const hi = memory.read(s.sp); s.sp = (s.sp + 1) & 0xffff; return lo | (hi << 8); };
  s.ix = pop(); s.iy = pop();
  let af = pop(); s.a = af >>> 8; s.f = af & 0xff;
  s.bc = pop(); s.de = pop(); s.hl = pop();
  af = (s.a << 8) | s.f; s.a = s.af2 >>> 8; s.f = s.af2 & 0xff; s.af2 = af;
  [s.bc, s.bc2] = [s.bc2, s.bc]; [s.de, s.de2] = [s.de2, s.de]; [s.hl, s.hl2] = [s.hl2, s.hl];
  af = pop(); s.a = af >>> 8; s.f = af & 0xff;
  s.bc = pop(); s.de = pop(); s.hl = pop(); s.pc = pop(); s.iff1 = true; s.iff2 = true;
  return s;
}
