// BASIC PAL ROM $5D83–$5DB0: DRAW command bytes and little-endian targets.
// This is data for the original table dispatcher, not a second DRAW parser.
const names = 'UDLRMEFGHABNXCS';
const targets = [0x5db1,0x5db4,0x5db9,0x5dbc,0x5dd8,0x5dca,0x5dc6,0x5dd1,0x5dc3,0x5e4e,0x5e46,0x5e42,0x5782,0x5e87,0x5e59];

export function readBasicDrawCommandByte(address) {
  if (!Number.isInteger(address) || address < 0 || address > 0xffff) throw new RangeError('Address must be 0–65535');
  const offset = address - 0x5d83;
  if (offset < 0 || offset > 45) return undefined;
  if (offset === 45) return 0;
  const index = Math.floor(offset / 3), part = offset % 3;
  if (part === 0) return names.charCodeAt(index) | ('MBNX'.includes(names[index]) ? 0 : 0x80);
  return part === 1 ? targets[index] & 0xff : targets[index] >>> 8;
}
