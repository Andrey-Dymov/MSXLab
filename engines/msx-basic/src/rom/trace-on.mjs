// BASIC entry $6438: LD A,$AF; LD ($F7C4),A; RET (TRON).
// The $AF byte is the XOR A opcode used by the adjacent TROFF entry.
export function traceOn(memory, flags) {
  if (!Number.isInteger(flags) || flags < 0 || flags > 0xff) {
    throw new RangeError('Flags must be a byte');
  }
  memory.write(0xf7c4, 0xaf);
  return { a: 0xaf, f: flags };
}
