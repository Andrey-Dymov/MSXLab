// MSX1 BIOS INIFNK $003E → $139D: copy ten function-key defaults.
// This models a BIOS service, not an MSX BASIC ROM procedure. It reads the
// active BIOS image at $13A9 and writes through the supplied mapped memory.
// Caller must select the checked MSX1 PAL BIOS implementation at $003E/$139D.
// Execution is atomic: interrupt handling during the copy is not modeled.
export function executeInifnk(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x003e) throw new RangeError('Expected BIOS INIFNK entry $003E');
  s.bc = 0xa0; s.de = 0xf87f; s.hl = 0x13a9;
  // LDIR is sequential: mapped writes and source/destination aliases matter.
  while (s.bc) {
    memory.write(s.de, memory.read(s.hl));
    s.hl = (s.hl + 1) & 0xffff; s.de = (s.de + 1) & 0xffff; s.bc--;
  }
  // On the checked WebMSX Z80, LDIR preserves S/Z/C and clears the other flags.
  s.f &= 0xc1;
  s.pc = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8);
  s.sp = (s.sp + 2) & 0xffff;
  return s;
}
