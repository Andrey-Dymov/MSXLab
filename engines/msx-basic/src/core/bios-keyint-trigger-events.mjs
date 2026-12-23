// PAL MSX1 BIOS IRQ $0CBA–$0CE7. Return at each real event or keyboard
// scan call so the caller supplies the behavior of those BIOS procedures.
export function stepBiosKeyInterruptTriggerEvents(memory, registers) {
  const s = { ...registers };
  const stages = { 0x0cba:[0xfc70,0x0cc1], 0x0cc1:[0xfc7c,0x0cc9], 0x0cc9:[0xfc76,0x0cd1], 0x0cd1:[0xfc79,0x0cd9], 0x0cd9:[0xfc73,0x0ce1] };
  const push = value => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 255); };
  const parity = value => { let p = value; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; return !(p & 1); };
  for (;;) {
    if (s.pc === 0x0ce1) {
      s.a = 0; s.f = 0x44; memory.write(0xfbd9, 0); push(0x0ce8); s.pc = 0x0d12; return s;
    }
    const stage = stages[s.pc];
    if (!stage) throw new RangeError('Expected BIOS IRQ trigger event continuation');
    if (s.pc === 0x0cba) {
      const carry = s.a & 1; s.a = (s.a >>> 1) | (carry << 7);
      s.f = (s.f & 0xc4) | (s.a & 0x28) | carry;
    } else {
      const old = s.bc & 255, carry = old >>> 7, value = ((old << 1) | (s.f & 1)) & 255;
      s.bc = (s.bc & 0xff00) | value;
      s.f = (value & 0xa8) | (value === 0 ? 0x40 : 0) | (parity(value) ? 4 : 0) | carry;
    }
    s.hl = stage[0]; s.pc = stage[1];
    if (s.f & 1) { push(s.pc); s.pc = 0x0ef1; return s; }
  }
}
