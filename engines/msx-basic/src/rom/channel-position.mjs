// BASIC $6CFB: HL = (PTRFIL) + 9; DE = 9; flags follow Z80 ADD HL,DE.
export function channelPosition(memory, flags) {
  if (!Number.isInteger(flags) || flags < 0 || flags > 0xff) throw new RangeError('Flags must be a byte');
  const pointer = memory.read(0xf864) | (memory.read(0xf865) << 8);
  const sum = pointer + 9;
  const hl = sum & 0xffff;
  const f = (flags & 0xc4) | ((hl >>> 8) & 0x28)
    | (((pointer & 0xfff) + 9 > 0xfff) ? 0x10 : 0) | (sum > 0xffff ? 1 : 0);
  return { hl, de: 9, f };
}
