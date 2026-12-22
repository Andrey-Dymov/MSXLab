// BASIC entry $589B: exchange BC with GXPOS, saving HL and BC on the stack.
export function exchangeGraphicsX(memory, { bc, hl, sp, a, f }) {
  for (const [name, value, max] of [['BC', bc, 0xffff], ['HL', hl, 0xffff], ['SP', sp, 0xffff], ['A', a, 0xff], ['F', f, 0xff]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  const wrap = address => address & 0xffff;
  const readWord = address => memory.read(wrap(address)) | (memory.read(wrap(address + 1)) << 8);
  const writeWord = (address, value) => {
    memory.write(wrap(address), value & 0xff);
    memory.write(wrap(address + 1), value >>> 8);
  };

  writeWord(sp - 2, hl);
  writeWord(sp - 4, bc);
  const oldX = readWord(0xfcb3);
  const stackedBc = readWord(sp - 4);
  writeWord(sp - 4, oldX);
  writeWord(0xfcb3, stackedBc);
  const restoredBc = readWord(sp - 4);
  const restoredHl = readWord(sp - 2);
  const pc = readWord(sp);
  return { a, f, bc: restoredBc, hl: restoredHl, sp: wrap(sp + 2), pc };
}
