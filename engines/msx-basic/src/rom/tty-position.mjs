// BASIC $7343: store A in TTYPOS; A and flags remain unchanged.
export function writeTtyPosition(memory, accumulator, flags) {
  if (!Number.isInteger(accumulator) || accumulator < 0 || accumulator > 0xff) throw new RangeError('Accumulator must be a byte');
  if (!Number.isInteger(flags) || flags < 0 || flags > 0xff) throw new RangeError('Flags must be a byte');
  memory.write(0xf661, accumulator);
  return { a: accumulator, f: flags };
}
