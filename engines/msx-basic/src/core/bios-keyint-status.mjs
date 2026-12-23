// PAL MSX1 BIOS $0C4D–$0C56 after H.KEYI returns. readStatus must perform
// the VDP port $99 read, including its device-side effects. Stop before H.TIMI
// or the non-VDP interrupt return; neither the hooks nor IRQ timing are modeled.
export function dispatchBiosKeyInterrupt(memory, registers, readStatus) {
  const s = { ...registers };
  if (s.pc !== 0x0c4d) throw new RangeError('Expected KEYINT status read');
  const status = readStatus();
  if (!Number.isInteger(status) || status < 0 || status > 255) throw new RangeError('Invalid VDP status');
  s.a = status;
  let bits = status, parity = 0;
  while (bits) { parity ^= bits & 1; bits >>>= 1; }
  s.f = 0x10 | (status & 0xa8) | (status === 0 ? 0x40 : 0) | (parity ? 0 : 4);
  if ((status & 0x80) === 0) { s.pc = 0x0d02; return s; }
  s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, 0x0c);
  s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, 0x56);
  s.pc = 0xfd9f;
  return s;
}
