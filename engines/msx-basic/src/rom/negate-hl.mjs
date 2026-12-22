// BASIC ROM $587B–$5882: negate HL; SCF uses the selected WebMSX Z80 semantics.
export function negateHl(hl) {
  if (!Number.isInteger(hl) || hl < 0 || hl > 0xffff) throw new RangeError('HL must be a word');
  const high = hl >>> 8;
  const low = (-hl) & 0xff;
  const intermediate = (low - high - ((hl & 0xff) === 0 ? 0 : 1)) & 0xff;
  const resultHigh = (intermediate - low) & 0xff;
  const overflow = ((intermediate ^ low) & (intermediate ^ resultHigh) & 0x80) !== 0;
  const f = (resultHigh & 0x80) | (resultHigh === 0 ? 0x40 : 0) | (overflow ? 0x04 : 0) | 1;
  return { hl: (resultHigh << 8) | low, a: resultHigh, f };
}
