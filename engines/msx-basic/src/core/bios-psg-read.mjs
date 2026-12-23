// MSX1 BIOS RDPSG $0096 / $110E, and INITIO register-14 helper $110C.
// A real low-byte port bus is required; this is not a PSG implementation.
// It models the selected MSX1 BIOS atomically, without timing or interrupts.
export function executeBiosPsgRead(memory, registers, ports) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (![0x0096, 0x110c, 0x110e].includes(s.pc)) throw new RangeError('Expected BIOS RDPSG entry');
  if (!ports || typeof ports.write !== 'function' || typeof ports.read !== 'function') throw new TypeError('Expected a port bus with read and write');
  if (s.pc === 0x110c) s.a = 0x0e;
  ports.write(0xa0, s.a);
  const value = ports.read(0xa2);
  if (!Number.isInteger(value) || value < 0 || value > 0xff) throw new RangeError('Port read must return a byte');
  s.a = value;
  s.pc = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8);
  s.sp = (s.sp + 2) & 0xffff;
  return s;
}
