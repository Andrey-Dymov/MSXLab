// MSX1 BIOS WRTPSG $0093 / INITIO helper $1102. The caller must supply a
// low-byte port bus; this service does not implement the PSG or emulate timing/interrupts.
// EI sets IFF1/IFF2; IFF2 was not independently observable in the WebMSX oracle.
export function executeBiosPsgWrite(memory, registers, ports) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x0093 && s.pc !== 0x1102) throw new RangeError('Expected BIOS WRTPSG entry');
  if (!ports || typeof ports.write !== 'function') throw new TypeError('Expected a port bus with write(port, value)');
  ports.write(0xa0, s.a);
  s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, s.a);
  s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, s.f);
  ports.write(0xa1, s.de & 0xff);
  // POP AF reads mapped memory, which may have side effects or ignore writes.
  s.f = memory.read(s.sp); s.sp = (s.sp + 1) & 0xffff;
  s.a = memory.read(s.sp); s.sp = (s.sp + 1) & 0xffff;
  s.pc = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8);
  s.sp = (s.sp + 2) & 0xffff;
  s.iff1 = true; s.iff2 = true;
  return s;
}
