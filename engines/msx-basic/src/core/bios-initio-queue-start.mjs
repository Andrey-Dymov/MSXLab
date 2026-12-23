import { executeBiosPsgWrite } from './bios-psg-write.mjs';

// One MSX1 PAL BIOS INITIO queue setup step: $04D3–$04E1, with the nested
// queue helpers $14DA and $1504 and PSG write $1102. Stops before $04E2.
// A real low-byte port bus is required. Interrupt timing is not modeled.
export function executeInitioQueueStart(memory, registers, ports) {
  let s = { ...registers };
  for (const [name, max] of [['pc', 0xffff], ['sp', 0xffff], ['hl', 0xffff], ['de', 0xffff], ['bc', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(s[name]) || s[name] < 0 || s[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (s.pc !== 0x04d3) throw new RangeError('Expected BIOS INITIO queue entry $04D3');
  if (!ports || typeof ports.write !== 'function') throw new TypeError('Expected a port bus with write');
  const read = address => memory.read(address & 0xffff), write = (address, value) => memory.write(address & 0xffff, value & 255);
  const word = address => read(address) | (read(address + 1) << 8);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, value); };
  const pop = () => { const value = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return value; };
  push(s.hl); push(s.de); push(s.bc); push((s.a << 8) | s.f);
  push(0x04da); push(s.bc); push(0x14de);
  const r1 = ((s.a << 1) | (s.a >>> 7)) & 255, r2 = ((r1 << 1) | (r1 >>> 7)) & 255;
  s.bc = (r2 + r1) & 255; s.hl = (word(0xf3f3) + s.bc) & 0xffff;
  if (pop() !== 0x14de) throw new Error('Queue pointer helper return changed');
  for (let i = 0; i < 3; i++) { write(s.hl, 0); s.hl = (s.hl + 1) & 0xffff; }
  const queueAf = pop(); s.a = queueAf >>> 8; s.f = queueAf & 255;
  write(s.hl, s.a); s.hl = (s.hl + 1) & 0xffff;
  write(s.hl, s.de & 255); s.hl = (s.hl + 1) & 0xffff; write(s.hl, s.de >>> 8);
  if (pop() !== 0x04da) throw new Error('Queue initialization return changed');
  const af = pop(); s.a = af >>> 8; s.f = af & 255;
  const old = s.a, result = old + 8, value = result & 255;
  s.a = value; s.f = (value & 0xa8) | (value === 0 ? 0x40 : 0) | (((old & 15) + 8 > 15) ? 0x10 : 0)
    | ((~(old ^ 8) & (old ^ value) & 0x80) ? 4 : 0) | (result > 255 ? 1 : 0);
  s.de &= 0xff00; push(0x04e2); s.pc = 0x1102;
  s = executeBiosPsgWrite(memory, s, ports);
  if (s.pc !== 0x04e2) throw new Error('PSG write return changed');
  return s;
}
