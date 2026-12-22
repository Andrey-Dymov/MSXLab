import { copyStringLoop } from './string-copy-loop.mjs';

// $69C3–$69DA: locate the destination offset and unpack the source descriptor.
// A is the maximum copy length, B is the one-based destination position.
export function prepareStringCopy(memory, { a, b, de, hl, sp, f }) {
  for (const [name, value, max] of [['A',a,255],['B',b,255],['DE',de,65535],['HL',hl,65535],['SP',sp,65535],['F',f,255]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 255);
  const saved = (sp - 2) & 0xffff;
  write(saved + 1, de >>> 8); write(saved, de);
  let c = (b - 1) & 255;
  const destLow = read(hl + 1), destHigh = read(hl + 2);
  hl = ((destHigh << 8 | destLow) + c) & 0xffff;
  b = a;
  de = read(saved) | (read(saved + 1) << 8);
  const sourceDescriptor = de;
  c = read(sourceDescriptor);
  de = read(sourceDescriptor + 1) | (read(sourceDescriptor + 2) << 8);
  a = c;
  // OR A: S/Z/5/3 and parity are computed; H/N/C are cleared.
  const parity = a.toString(2).split('1').length % 2 === 1;
  f = (a & 0xa8) | (a === 0 ? 0x40 : 0) | (parity ? 4 : 0);
  if (c !== 0) ({ a, b, c, de, hl, f } = copyStringLoop(memory, { b, c, de, hl, f }));
  const pc = read(sp) | (read(sp + 1) << 8);
  return { a, b, c, de, hl, f, pc, sp: (sp + 2) & 0xffff };
}
