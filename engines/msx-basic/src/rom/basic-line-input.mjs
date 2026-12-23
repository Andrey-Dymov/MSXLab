// LINE INPUT dispatch and input preparation, BASIC $4B0E–$4B39.
// Token matching, prompt, variable lookup, BIOS input and string creation are boundaries.
export function stepBasicLineInput(memory, registers) {
  const s = { ...registers };
  const push = value => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 255); };
  const pop = () => { const v = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8); s.sp = (s.sp + 2) & 0xffff; return v; };
  const call = (target, ret) => { push(ret); s.pc = target; };
  const compare = operand => { const a = s.a, diff = a - operand, result = diff & 255; s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0) | ((a ^ operand ^ diff) & 0x10) | (((a ^ operand) & (a ^ result) & 0x80) ? 4 : 0) | 2 | (diff < 0 ? 1 : 0); };
  switch (s.pc) {
    case 0x4b0e: compare(0x85); if (!(s.f & 0x40)) s.pc = 0x58a7; else call(0x0008, 0x4b14); break;
    case 0x4b15: compare(0x23); if (s.f & 0x40) s.pc = 0x6d8f; else call(0x4b7b, 0x4b1d); break;
    case 0x4b1d: call(0x5ea4, 0x4b20); break;
    case 0x4b20: call(0x3058, 0x4b23); break;
    case 0x4b23: push(s.de); push(s.hl); call(0x00b1, 0x4b28); break;
    case 0x4b28: s.de = pop(); s.bc = pop(); if (s.f & 1) s.pc = 0x63fe; else { push(s.bc); push(s.de); s.bc &= 0xff; call(0x6638, 0x4b34); } break;
    case 0x4b34: s.hl = pop(); s.a = 3; s.pc = 0x4892; break;
    default: throw new RangeError('Unsupported BASIC LINE INPUT entry');
  }
  return s;
}
