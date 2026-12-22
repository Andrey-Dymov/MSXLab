// BASIC 1.0 entry $2EE6: INC HL; RET. Z80 flags remain unchanged.
export function incrementHl(hl, flags) {
  requireRange(hl, 0xffff, 'HL');
  requireRange(flags, 0xff, 'F');
  return { hl: (hl + 1) & 0xffff, f: flags };
}

// BASIC 1.0 entry $3295: DEC HL; RET. Z80 flags remain unchanged.
export function decrementHl(hl, flags) {
  requireRange(hl, 0xffff, 'HL');
  requireRange(flags, 0xff, 'F');
  return { hl: (hl - 1) & 0xffff, f: flags };
}

// BASIC 1.0 entry $3293: DEC A; RET. Carry is preserved.
export function decrementA(a, flags) {
  requireRange(a, 0xff, 'A');
  requireRange(flags, 0xff, 'F');
  const result = (a - 1) & 0xff;
  const f = (result & 0xa8) | (result === 0 ? 0x40 : 0)
    | ((a & 0x0f) === 0 ? 0x10 : 0) | (a === 0x80 ? 0x04 : 0)
    | 0x02 | (flags & 0x01);
  return { a: result, f };
}

function requireRange(value, max, name) {
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`${name} must be an integer in range`);
  }
}
