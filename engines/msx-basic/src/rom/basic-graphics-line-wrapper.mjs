// BASIC $58FC–$5911: draw a line and update the logical graphics cursor.
export function stepBasicGraphicsLineWrapper(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff);
  const write = (p, v) => memory.write(p & 0xffff, v & 0xff);
  const push = v => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, v); };
  const pop = () => { const v = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return v; };
  if (s.pc === 0x58fc) {
    push(s.bc); push(s.de); push(s.hl); push(0x5902); s.pc = 0x593c;
  } else if (s.pc === 0x5902) {
    write(0xfcb3, read(0xfcb7)); write(0xfcb4, read(0xfcb8));
    write(0xfcb5, read(0xfcb9)); write(0xfcb6, read(0xfcba));
    s.hl = pop(); s.de = pop(); s.bc = pop(); s.pc = pop();
  } else throw new RangeError('Unsupported graphics line wrapper entry');
  return s;
}

// BASIC $59B4–$59BB: unsigned divide DE by two, including Z80 flags.
export function halveBasicGraphicsDelta(registers) {
  const s = { ...registers }, d = s.de >>> 8, e = s.de & 255;
  const parity = v => { v ^= v >>> 4; v ^= v >>> 2; v ^= v >>> 1; return !(v & 1); };
  const rotatedD = d >>> 1;
  const rotatedE = (e >>> 1) | ((d & 1) << 7);
  s.de = (rotatedD << 8) | rotatedE;
  s.a = rotatedE;
  s.f = (d & 0x80) | (d === 0 ? 0x40 : 0) | (parity(d) ? 4 : 0) | (rotatedE & 0x28) | (e & 1);
  return s;
}
