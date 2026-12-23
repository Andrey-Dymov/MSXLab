// PAL MSX1 BIOS helper $7FCB–$7FDD. Changes secondary page 0 selection
// through $FFFF and returns; page-3 expanded slot and interrupt timing are
// supplied by the bus and caller. The surrounding read/write patch is separate.
export function executeExpandedSlotSelect(bus, registers) {
  const s = {...registers};
  for (const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['de',65535],['bc',65535],['a',255],['f',255]])
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  if (s.pc !== 0x7fcb) throw new RangeError('Expected BIOS expanded slot helper $7FCB');
  const previous = (~bus.read(0xffff)) & 255;
  const next = (previous & 0xfc) | ((s.a >>> 2) & 3);
  s.bc = (previous << 8) | (s.bc & 255);
  s.de = (next << 8) | (s.de & 255);
  let parity = next; parity ^= parity >>> 4; parity ^= parity >>> 2; parity ^= parity >>> 1;
  s.f = (next & 0xa8) | (next === 0 ? 0x40 : 0) | (!(parity & 1) ? 4 : 0);
  bus.write(0xffff, next);
  s.a = s.de & 255;
  s.pc = bus.read(s.sp) | (bus.read((s.sp + 1) & 65535) << 8);
  s.sp = (s.sp + 2) & 65535;
  return s;
}
