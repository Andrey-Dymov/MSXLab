// BASIC $5583: PUSH HL; DEC HL; LD (HL),B; DEC HL; LD (HL),C;
// DEC HL; LD (HL),A; POP HL; RET. Memory writes wrap at 16 bits.
export function storeToken(memory, { a, b, c, f, hl, sp }) {
  for (const [name, value, max] of [['A', a, 255], ['B', b, 255], ['C', c, 255], ['F', f, 255], ['HL', hl, 65535], ['SP', sp, 65535]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  const at = value => value & 0xffff;
  memory.write(at(sp - 1), hl >>> 8);
  memory.write(at(sp - 2), hl & 255);
  memory.write(at(hl - 1), b);
  memory.write(at(hl - 2), c);
  memory.write(at(hl - 3), a);
  const restoredHl = memory.read(at(sp - 2)) | (memory.read(at(sp - 1)) << 8);
  const pc = memory.read(sp) | (memory.read(at(sp + 1)) << 8);
  return { a, b, c, f, hl: restoredHl, sp: at(sp + 2), pc };
}
