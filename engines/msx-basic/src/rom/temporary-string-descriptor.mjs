// BASIC ROM $662A: store length and DE in DSCTMP, preserving F.
export function makeTemporaryStringDescriptor(memory, { a, de, sp, f }) {
  for (const [name, value, max] of [['A', a, 255], ['DE', de, 65535], ['SP', sp, 65535], ['F', f, 255]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  const at = address => address & 0xffff;
  // PUSH HL stores DSCTMP before writing its descriptor; overlap is observable.
  memory.write(at(sp - 1), 0xf6);
  memory.write(at(sp - 2), 0x98);
  memory.write(0xf698, a);
  memory.write(0xf699, de & 0xff);
  memory.write(0xf69a, de >>> 8);
  const hl = memory.read(at(sp - 2)) | (memory.read(at(sp - 1)) << 8);
  const pc = memory.read(sp) | (memory.read(at(sp + 1)) << 8);
  return { a, de, hl, sp: at(sp + 2), pc, f };
}
