// BASIC $63DE: DATPTR = HL, then exchange DE and HL; flags remain unchanged.
export function updateDataPointer(memory, hl, de, flags) {
  for (const [name, value, max] of [['HL', hl, 0xffff], ['DE', de, 0xffff], ['F', flags, 0xff]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  memory.write(0xf6c8, hl & 0xff);
  memory.write(0xf6c9, hl >>> 8);
  return { hl: de, de: hl, f: flags };
}
