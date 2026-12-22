// BASIC $6D79: load the current channel-control byte; flags and HL are unchanged.
export function readChannelByte(memory, hl, flags) {
  if (!Number.isInteger(hl) || hl < 0 || hl > 0xffff) throw new RangeError('HL must be a word');
  if (!Number.isInteger(flags) || flags < 0 || flags > 0xff) throw new RangeError('Flags must be a byte');
  return { a: memory.read(hl), f: flags, hl };
}
