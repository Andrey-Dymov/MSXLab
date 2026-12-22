// BASIC ROM $7300: POP BC; POP DE; POP HL; RET.
export function restoreOutputRegisters(memory, sp, flags) {
  if (!Number.isInteger(sp) || sp < 0 || sp > 0xffff || !Number.isInteger(flags) || flags < 0 || flags > 0xff) {
    throw new RangeError('SP must be a word and F must be a byte');
  }
  const word = address => memory.read(address & 0xffff) | (memory.read((address + 1) & 0xffff) << 8);
  return { bc: word(sp), de: word(sp + 2), hl: word(sp + 4), pc: word(sp + 6), sp: (sp + 8) & 0xffff, f: flags };
}
