// BASIC ROM $5300: LD (DORES),A; XOR A; RET.
export function writeDataFlags(memory, a) {
  requireByte(a);
  memory.write(0xf664, a);
  return { a: 0, f: 0x44 };
}

// BASIC ROM $5E3D: XOR A; LD (DRWFLG),A; RET.
export function clearDrawFlags(memory) {
  memory.write(0xfcbb, 0);
  return { a: 0, f: 0x44 };
}

// BASIC ROM $5E48: LD HL,DRWFLG; OR (HL); LD (HL),A; RET.
export function orDrawFlags(memory, a) {
  requireByte(a);
  const value = a | memory.read(0xfcbb);
  memory.write(0xfcbb, value);
  let parity = 0;
  for (let bits = value; bits; bits >>>= 1) parity ^= bits & 1;
  const f = (value & 0xa8) | (value === 0 ? 0x40 : 0) | (parity ? 0 : 0x04);
  return { a: value, f, hl: 0xfcbb };
}

function requireByte(value) {
  if (!Number.isInteger(value) || value < 0 || value > 0xff) {
    throw new RangeError('A must be a byte');
  }
}
