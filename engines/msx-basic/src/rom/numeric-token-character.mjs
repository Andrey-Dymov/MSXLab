// BASIC ROM $46E0: CP '0'; CCF; INC A; DEC A; RET.
// The caller establishes the upper character bound before entering this path.
export function numericTokenCharacter(a) {
  if (!Number.isInteger(a) || a < 0 || a > 0xff) {
    throw new RangeError('A must be a byte');
  }
  const f = (a & 0xa8) | (a === 0 ? 0x40 : 0)
    | ((a & 0x0f) === 0x0f ? 0x10 : 0)
    | (a === 0x7f ? 0x04 : 0) | 0x02 | (a >= 0x30 ? 1 : 0);
  return { a, f };
}
