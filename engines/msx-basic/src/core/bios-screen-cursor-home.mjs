// PAL MSX1 BIOS $0792–$07A0, cursor home $0A7F–$0A84/$0A69–$0A6C.
// Stops at $0B26 before function-key display; IRQ delivery remains external.
export function initializeBiosScreenCursor(memory, registers) {
  const s = { ...registers };
  if (s.pc !== 0x0792) throw new RangeError('Expected screen cursor home entry $0792');
  const read = p => memory.read(p & 0xffff), write = (p, v) => memory.write(p & 0xffff, v & 255);
  // CALL $0A7F; writes may alias the cursor state or the return address.
  s.sp = (s.sp - 1) & 0xffff; write(s.sp, 0x07);
  s.sp = (s.sp - 1) & 0xffff; write(s.sp, 0x95);
  s.hl = 0x0101; write(0xf3dc, s.hl & 255); write(0xf3dd, s.hl >>> 8);
  s.pc = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff;
  if (s.pc !== 0x0795) return s;
  s.hl = 0xfbb2; s.bc = (s.bc & 0xff) | 0x1800;
  while (s.bc >>> 8) { write(s.hl, s.bc >>> 8); s.hl = (s.hl + 1) & 0xffff; s.bc = ((s.bc - 0x100) & 0xffff); }
  s.pc = 0x0b26;
  return s;
}
