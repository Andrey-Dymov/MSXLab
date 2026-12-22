// BASIC ROM $69DB: copy bytes until C reaches zero or DJNZ exhausts B.
export function copyStringLoop(memory, { b, c, de, hl, f }) {
  for (const [name, value, max] of [['B', b, 255], ['C', c, 255], ['DE', de, 65535], ['HL', hl, 65535], ['F', f, 255]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  let a;
  while (true) {
    a = memory.read(de);
    memory.write(hl, a);
    de = (de + 1) & 0xffff;
    hl = (hl + 1) & 0xffff;
    const previous = c;
    c = (c - 1) & 0xff;
    f = (c & 0xa8) | (c === 0 ? 0x40 : 0) | ((previous & 0x0f) === 0 ? 0x10 : 0)
      | (previous === 0x80 ? 0x04 : 0) | 0x02 | (f & 1);
    if (c === 0) break;
    b = (b - 1) & 0xff;
    if (b === 0) break;
  }
  return { a, b, c, de, hl, f };
}
