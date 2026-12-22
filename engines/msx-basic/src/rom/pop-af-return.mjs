// BASIC ROM $66A7: POP AF; RET.
export function popAfAndReturn(memory, sp) {
  if (!Number.isInteger(sp) || sp < 0 || sp > 0xffff) throw new RangeError('SP must be a word');
  const at = address => memory.read(address & 0xffff);
  return { f: at(sp), a: at(sp + 1), pc: at(sp + 2) | (at(sp + 3) << 8), sp: (sp + 4) & 0xffff };
}
