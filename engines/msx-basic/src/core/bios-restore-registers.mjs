// MSX1 PAL BIOS common return tail $08DA–$08DE. This is shared by INITIO and
// character output. No interrupts delivered while this atomic step executes.
export function executeBiosRestoreRegisters(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x08da && s.pc !== 0x08db) throw new RangeError('Expected BIOS register restore tail');
  const pop = () => { const value = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8); s.sp = (s.sp + 2) & 0xffff; return value; };
  if (s.pc === 0x08da) { const af = pop(); s.a = af >>> 8; s.f = af & 0xff; }
  s.bc = pop(); s.de = pop(); s.hl = pop(); s.pc = pop();
  return s;
}
