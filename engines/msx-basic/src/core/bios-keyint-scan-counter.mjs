// PAL MSX1 BIOS $0C90–$0C98: decrement SCNCNT, skip scanning or prepare
// the joystick-0 call. The actual input device and its timing are external.
export function stepBiosKeyInterruptScanCounter(memory, registers) {
  const s = { ...registers };
  if (s.pc !== 0x0c90) throw new RangeError('Expected IRQ scan counter entry $0C90');
  s.hl = 0xf3f6;
  const old = memory.read(s.hl), value = (old - 1) & 0xff;
  memory.write(s.hl, value);
  s.f = (s.f & 1) | (value & 0xa8) | (value === 0 ? 0x40 : 0) |
    ((old & 15) === 0 ? 0x10 : 0) | (old === 0x80 ? 4 : 0) | 2;
  if (value !== 0) { s.pc = 0x0d02; return s; }
  memory.write(s.hl, 1); // Actual PAL ROM reload; other BIOS versions may differ.
  s.a = 0;
  s.f = 0x44;
  s.pc = 0x0c99;
  return s;
}
