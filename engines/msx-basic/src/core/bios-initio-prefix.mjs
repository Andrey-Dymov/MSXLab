import { executeBiosPsgWrite } from './bios-psg-write.mjs';
import { executeBiosPsgRead } from './bios-psg-read.mjs';

// Selected MSX1 PAL BIOS INITIO prefix $003B/$049D–$04BC; stops at $04BD.
// A real PSG/port bus must be supplied, including printer port $90 and input
// from $A2. No sound timing or interrupt delivery during calls is modeled.
export function executeInitioPrefix(memory, registers, ports) {
  let s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x003b && s.pc !== 0x049d) throw new RangeError('Expected BIOS INITIO prefix entry');
  if (!ports || typeof ports.write !== 'function' || typeof ports.read !== 'function') throw new TypeError('Expected a port bus with read and write');
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 0xff);
  };
  const writePsg = (index, value, ret) => {
    s.a = index; s.de = (s.de & 0xff00) | value;
    push(ret); s.pc = 0x1102; s = executeBiosPsgWrite(memory, s, ports);
    if (s.pc !== ret) throw new Error('PSG write changed BIOS return address');
  };
  writePsg(7, 0x80, 0x04a4);
  writePsg(15, 0xcf, 0x04ab);
  writePsg(11, 0x0b, 0x04b1);
  push(0x04b4); s.pc = 0x110c; s = executeBiosPsgRead(memory, s, ports);
  if (s.pc !== 0x04b4) throw new Error('PSG read changed BIOS return address');
  s.a &= 0x40; s.f = s.a ? 0x10 : 0x54;
  memory.write(0xfcad, s.a);
  s.a = 0xff; ports.write(0x90, s.a); s.pc = 0x04bd;
  return s;
}
