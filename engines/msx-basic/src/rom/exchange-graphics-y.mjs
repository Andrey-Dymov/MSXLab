// BASIC entry $588E: exchange DE with GYPOS, preserving HL through the stack.
export function exchangeGraphicsY(memory, { de, hl, sp, a, f }) {
  for (const [name, value, max] of [['DE', de, 0xffff], ['HL', hl, 0xffff], ['SP', sp, 0xffff], ['A', a, 0xff], ['F', f, 0xff]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  const wrap = address => address & 0xffff;
  memory.write(wrap(sp - 1), hl >>> 8);
  memory.write(wrap(sp - 2), hl & 0xff);
  const oldY = memory.read(0xfcb5) | (memory.read(0xfcb6) << 8);
  memory.write(0xfcb5, de & 0xff);
  memory.write(0xfcb6, de >>> 8);
  const restoredHl = memory.read(wrap(sp - 2)) | (memory.read(wrap(sp - 1)) << 8);
  const pc = memory.read(sp) | (memory.read(wrap(sp + 1)) << 8);
  return { a, f, de: oldY, hl: restoredHl, sp: wrap(sp + 2), pc };
}
