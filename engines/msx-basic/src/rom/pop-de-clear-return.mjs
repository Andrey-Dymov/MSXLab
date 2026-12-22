// BASIC ROM $695A: POP DE; XOR A; RET.
export function popDeClearAndReturn(memory, sp) {
  if (!Number.isInteger(sp) || sp < 0 || sp > 0xffff) throw new RangeError('SP must be a word');
  const word = address => memory.read(address & 0xffff) | (memory.read((address + 1) & 0xffff) << 8);
  return { de: word(sp), pc: word(sp + 2), sp: (sp + 4) & 0xffff, a: 0, f: 0x44 };
}
