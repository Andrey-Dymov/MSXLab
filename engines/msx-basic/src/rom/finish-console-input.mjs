// BASIC ROM $7391: terminate the input buffer and return BUFMIN in HL.
export function finishConsoleInput(memory, hl) {
  if (!Number.isInteger(hl) || hl < 0 || hl > 0xffff) {
    throw new RangeError('HL must be a word');
  }
  memory.write(hl, 0);
  return { a: 0, f: 0x44, hl: 0xf55d };
}
