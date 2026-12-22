// BASIC ROM $5007: EX DE,HL; LD HL,$F39A; ADD HL,BC; EX DE,HL; RET.
export function usrTableAddress({ bc, hl, flags }) {
  for (const [name, value, max] of [['BC', bc, 0xffff], ['HL', hl, 0xffff], ['F', flags, 0xff]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) {
      throw new RangeError(`${name} out of range`);
    }
  }
  const sum = 0xf39a + bc;
  const result = sum & 0xffff;
  const f = (flags & 0xc4) | ((result >>> 8) & 0x28)
    | (((0xf39a & 0x0fff) + (bc & 0x0fff) > 0x0fff) ? 0x10 : 0)
    | (sum > 0xffff ? 1 : 0);
  return { de: result, hl, f };
}
