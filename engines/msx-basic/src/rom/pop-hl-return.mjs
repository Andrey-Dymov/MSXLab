// BASIC ROM $63A6, $67EC, $6CF3 and $7500: POP HL; RET.
export function popHlAndReturn(memory, sp, flags) {
  if (!Number.isInteger(sp) || sp < 0 || sp > 0xffff || !Number.isInteger(flags) || flags < 0 || flags > 0xff) {
    throw new RangeError('SP must be a word and F must be a byte');
  }
  const word = address => memory.read(address & 0xffff) | (memory.read((address + 1) & 0xffff) << 8);
  return { hl: word(sp), pc: word(sp + 2), sp: (sp + 4) & 0xffff, f: flags };
}
