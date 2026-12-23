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

// BASIC $5912–$593B: draw four sides of a box using the line routine.
export function stepBasicGraphicsBox(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff);
  const word = p => read(p) | (read(p + 1) << 8);
  const writeWord = (p, v) => { memory.write(p, v & 255); memory.write((p + 1) & 0xffff, v >>> 8); };
  const push = v => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v & 255); };
  const pop = () => { const v = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return v; };
  const line = ret => { push(ret); s.pc = 0x58fc; };
  switch (s.pc) {
    case 0x5912: push(s.hl); s.hl = word(0xfcb5); push(s.hl); push(s.de); [s.de, s.hl] = [s.hl, s.de]; line(0x591c); break;
    case 0x591c: s.hl = pop(); writeWord(0xfcb5, s.hl); [s.de, s.hl] = [s.hl, s.de]; line(0x5924); break;
    case 0x5924: s.hl = pop(); writeWord(0xfcb5, s.hl); s.hl = word(0xfcb3); push(s.bc); s.bc = s.hl; line(0x5931); break;
    case 0x5931: s.hl = pop(); writeWord(0xfcb3, s.hl); s.bc = s.hl; line(0x593a); break;
    case 0x593a: s.hl = pop(); s.pc = pop(); break;
    default: throw new RangeError('Unsupported graphics box entry');
  }
  return s;
}
