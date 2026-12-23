// MSX1 BIOS DCOMPR $0020 → $146A. This is a BIOS service, not BASIC code.
// Caller must select the checked MSX1 PAL BIOS; interrupts are not modeled.
export function executeDcompr(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x0020) throw new RangeError('Expected BIOS DCOMPR entry $0020');
  const subtract = (a, b) => {
    const diff = a - b, value = diff & 0xff;
    return [value, (value & 0xa8) | (value === 0 ? 0x40 : 0) | ((a ^ b ^ diff) & 0x10)
      | (((a ^ b) & (a ^ value) & 0x80) ? 4 : 0) | 2 | (diff < 0 ? 1 : 0)];
  };
  [s.a, s.f] = subtract(s.hl >>> 8, s.de >>> 8);
  if (s.a === 0) [s.a, s.f] = subtract(s.hl & 0xff, s.de & 0xff);
  s.pc = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8);
  s.sp = (s.sp + 2) & 0xffff;
  return s;
}
