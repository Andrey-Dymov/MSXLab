// BASIC $46E8–$4717. Stops at the BIOS conversion/copy entry point.
export function dispatchNumericConstant(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['a', 255], ['f', 255], ['hl', 65535], ['de', 65535]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  const readWord = p => memory.read(p & 65535) | memory.read((p + 1) & 65535) << 8;
  const cp = (a, b) => {
    const d = a - b;
    return (d & 0x80) | (b & 0x28) | (d === 0 ? 0x40 : 0) | ((a ^ b ^ d) & 0x10)
      | (((a ^ b) & (a ^ d) & 0x80) ? 4 : 0) | 2 | (d < 0 ? 1 : 0);
  };
  s.a = memory.read(0xf668);
  s.f = cp(s.a, 15);
  if (s.a < 15) {
    s.f = cp(s.a, 13);
    if (s.a >= 13) {
      s.hl = readWord(0xf66a);
      if (s.a === 13) {
        s.hl = (s.hl + 4) & 65535;
        s.de = memory.read((s.hl - 1) & 65535) | memory.read(s.hl) << 8;
        [s.hl, s.de] = [s.de, s.hl];
      }
      s.pc = 0x3236;
      return s;
    }
  }
  s.a = memory.read(0xf669);
  memory.write(0xf663, s.a);
  s.f = cp(s.a, 2);
  if (s.a === 2) {
    s.hl = readWord(0xf66a);
    memory.write(0xf7f8, s.hl & 255); memory.write(0xf7f9, s.hl >>> 8);
  }
  s.hl = 0xf66a;
  s.pc = 0x2f08;
  return s;
}
