import { executeExpandedSlotSelect } from './bios-expanded-select.mjs';

// PAL ROM $7FBE–$7FCA: RDSLT/WRSLT patch around the separately
// transferred $7FCB helper. Slot mapping and interrupt timing are external.
export function executeExpandedSlotAccess(bus, registers) {
  const s = {...registers};
  for (const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['de',65535],['bc',65535],['a',255],['f',255]])
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  if (s.pc !== 0x7fbe && s.pc !== 0x7fc4) throw new RangeError('Expected expanded slot read or write entry');
  const isWrite = s.pc === 0x7fc4;
  const ret = isWrite ? 0x7fc7 : 0x7fc1;
  s.sp = (s.sp - 1) & 65535; bus.write(s.sp, ret >>> 8);
  s.sp = (s.sp - 1) & 65535; bus.write(s.sp, ret & 255);
  s.pc = 0x7fcb;
  const t = executeExpandedSlotSelect(bus, s);
  if (t.pc !== ret) throw new Error('Expanded slot helper return was modified');
  if (isWrite) bus.write(t.hl, t.de & 255);
  else t.de = (t.de & 0xff00) | bus.read(t.hl);
  t.a = t.bc >>> 8;
  bus.write(0xffff, t.a);
  t.a = t.de & 255;
  t.pc = bus.read(t.sp) | (bus.read((t.sp + 1) & 65535) << 8);
  t.sp = (t.sp + 2) & 65535;
  return t;
}
