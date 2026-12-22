// BASIC ROM $7D71: LD L,0; INC H; RET, leaving carry unchanged.
export function ramSearchNextPage(h, flags) {
  if (!Number.isInteger(h) || h < 0 || h > 255 || !Number.isInteger(flags) || flags < 0 || flags > 255) {
    throw new RangeError('H and F must be bytes');
  }
  const next = (h + 1) & 0xff;
  const f = (next & 0xa8) | (next === 0 ? 0x40 : 0)
    | ((h & 0x0f) === 0x0f ? 0x10 : 0) | (h === 0x7f ? 0x04 : 0) | (flags & 1);
  return { hl: next << 8, f };
}
