// BASIC $7758–$7765: overlapping PUT and GET dispatch entries.
export function stepBasicPutGetEntry(_memory, registers) {
  const s = { ...registers };
  if (s.pc === 0x7758) {
    s.bc = 0x8000 | (s.bc & 0xff);
    // The PUT entry executes $775A as LD DE,$0006, overlapping GET's LD B,0.
    s.de = 6;
  } else if (s.pc === 0x775b) {
    s.bc &= 0xff;
  } else {
    throw new RangeError('Unsupported BASIC PUT/GET entry');
  }
  const a = s.a, operand = 0xc7, difference = a - operand, result = difference & 0xff;
  s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
    | ((a ^ operand ^ difference) & 0x10)
    | (((a ^ operand) & (a ^ result) & 0x80) ? 4 : 0) | 2 | (difference < 0 ? 1 : 0);
  if (result === 0) s.pc = 0x7aaf;
  else { s.a = s.bc >>> 8; s.pc = 0x6c35; }
  return s;
}
