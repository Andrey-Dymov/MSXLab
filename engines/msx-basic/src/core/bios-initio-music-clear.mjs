// A separately checked MSX1 BIOS INITIO segment $04BD–$04D2, not the whole
// INITIO service. PSG setup and remaining queue initialization are boundaries.
// This models the PAL BIOS with interrupts held off during the segment.
export function clearInitioMusicState(memory, registers) {
  const s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x04bd) throw new RangeError('Expected BIOS INITIO entry $04BD');
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 0xff);
  };
  push(s.hl); push(s.de); push(s.bc); push((s.a << 8) | s.f);
  s.hl = 0xfb3f; s.bc = (0x71 << 8) | (s.bc & 0xff); s.a = 0; s.f = 0x44;
  // The byte writes are sequential, including any alias with the stack.
  do {
    memory.write(s.hl, s.a); s.hl = (s.hl + 1) & 0xffff;
    s.bc = ((((s.bc >>> 8) - 1) & 0xff) << 8) | (s.bc & 0xff);
  } while (s.bc >>> 8);
  s.de = 0xf975; s.bc = 0x7f00 | (s.bc & 0xff); s.hl = 128; s.pc = 0x04d3;
  return s;
}
