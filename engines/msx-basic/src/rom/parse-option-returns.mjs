function stackWord(memory, address) {
  return memory.read(address & 0xffff) | (memory.read((address + 1) & 0xffff) << 8);
}

function requireState(sp, flags) {
  if (!Number.isInteger(sp) || sp < 0 || sp > 0xffff || !Number.isInteger(flags) || flags < 0 || flags > 0xff) {
    throw new RangeError('SP must be a word and F must be a byte');
  }
}

// BASIC ROM $7830: POP HL; SCF; RET, with the selected WebMSX SCF flags.
export function returnOptionWithCarry(memory, sp, flags) {
  requireState(sp, flags);
  return { hl: stackWord(memory, sp), pc: stackWord(memory, sp + 2), sp: (sp + 4) & 0xffff, f: (flags & 0xc4) | 1 };
}

// BASIC ROM $7833: POP BC; LD BC,$0C05; RET, preserving flags.
export function returnDefaultOption(memory, sp, flags) {
  requireState(sp, flags);
  // The popped value is overwritten, but both stack reads still occur.
  stackWord(memory, sp);
  return { bc: 0x0c05, pc: stackWord(memory, sp + 2), sp: (sp + 4) & 0xffff, f: flags };
}
