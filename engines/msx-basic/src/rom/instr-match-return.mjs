// BASIC ROM $695D: restore search context and compute its one-based match position.
export function instrMatchReturn(memory, sp) {
  if (!Number.isInteger(sp) || sp < 0 || sp > 0xffff) throw new RangeError('SP must be a word');
  const word = address => memory.read(address & 0xffff) | (memory.read((address + 1) & 0xffff) << 8);
  const hl = word(sp);
  // Both DE pops are observable reads, even though the second overwrites the first.
  word(sp + 2);
  const de = word(sp + 4);
  const bc = word(sp + 6);
  const difference = ((bc >>> 8) - (hl >>> 8)) & 0xff;
  const sum = difference + (bc & 0xff);
  const beforeIncrement = sum & 0xff;
  const a = (beforeIncrement + 1) & 0xff;
  const f = (a & 0xa8) | (a === 0 ? 0x40 : 0)
    | ((beforeIncrement & 0x0f) === 0x0f ? 0x10 : 0)
    | (beforeIncrement === 0x7f ? 0x04 : 0) | (sum > 0xff ? 1 : 0);
  return { a, f, hl, de, bc, pc: word(sp + 8), sp: (sp + 10) & 0xffff };
}
