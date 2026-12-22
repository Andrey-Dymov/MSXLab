// Bitwise cores of BASIC OR, AND and XOR at $4F91, $4F9B and $4FA5.
// H, D and E are preserved. A and L receive the high and low result bytes.
function logicalWord(h, l, d, e, operator) {
  for (const [name, value] of [['H', h], ['L', l], ['D', d], ['E', e]]) {
    if (!Number.isInteger(value) || value < 0 || value > 0xff) {
      throw new RangeError(`${name} must be a byte`);
    }
  }
  const a = operator(h, d);
  const low = operator(l, e);
  let bits = a;
  let parity = 0;
  while (bits !== 0) {
    parity ^= bits & 1;
    bits >>>= 1;
  }
  const flags = (a & 0xa8) | (a === 0 ? 0x40 : 0)
    | (parity === 0 ? 0x04 : 0) | (operator === and ? 0x10 : 0);
  return { a, l: low, f: flags };
}

const or = (a, b) => a | b;
const and = (a, b) => a & b;
const xor = (a, b) => a ^ b;

export const orWord = (h, l, d, e) => logicalWord(h, l, d, e, or);
export const andWord = (h, l, d, e) => logicalWord(h, l, d, e, and);
export const xorWord = (h, l, d, e) => logicalWord(h, l, d, e, xor);
