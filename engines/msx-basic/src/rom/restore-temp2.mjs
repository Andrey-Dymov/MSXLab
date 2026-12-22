// BASIC ROM $60AD: LD HL,($F6BC); RET. Flags are unchanged.
export function restoreTemp2(memory, flags) {
  if (!Number.isInteger(flags) || flags < 0 || flags > 255) {
    throw new RangeError('F must be a byte');
  }
  return { hl: memory.read(0xf6bc) | (memory.read(0xf6bd) << 8), f: flags };
}
