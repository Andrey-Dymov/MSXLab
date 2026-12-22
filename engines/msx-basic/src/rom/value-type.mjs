// BASIC $55A3: SUB 3; OR A; RET. A is the input, F is recomputed.
export function valueTypeTail(a) {
  requireByte(a);
  const value = (a - 3) & 0xff;
  let bits = value;
  let parity = 0;
  while (bits) { parity ^= bits & 1; bits >>>= 1; }
  return { a: value, f: (value & 0xa8) | (value === 0 ? 0x40 : 0) | (parity === 0 ? 0x04 : 0) };
}

// BASIC $5597: load VALTYP ($F663), compare to 8, enter the common tail.
// Match the WebMSX reference SCF, which clears undocumented flag bits 3/5.
// Actual Z80 variants can differ in these undocumented bits.
export function getValueType(memory) {
  const type = memory.read(0xf663);
  requireByte(type);
  const result = valueTypeTail(type);
  if (type < 8) result.f = (result.f & 0xd7) | 1;
  return result;
}

function requireByte(value) {
  if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Expected a byte');
}
