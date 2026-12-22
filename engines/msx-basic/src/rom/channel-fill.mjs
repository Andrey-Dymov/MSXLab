// BASIC ROM $6CF5 and $6CF6: fill B bytes starting at HL; B=0 fills 256 bytes.
export function fillChannel(memory, { a, b, hl, f }, clearAccumulator = false) {
  for (const [name, value, max] of [['A', a, 255], ['B', b, 255], ['HL', hl, 65535], ['F', f, 255]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw new RangeError(`${name} out of range`);
  }
  if (clearAccumulator) {
    a = 0;
    f = 0x44;
  }
  const count = b || 256;
  for (let i = 0; i < count; i++) memory.write((hl + i) & 0xffff, a);
  return { a, b: 0, hl: (hl + count) & 0xffff, f };
}
