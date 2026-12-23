// BASIC INPUT/READ $4B6C–$4BA9. External calls yield at their entry points.
export function hasInputPrompt(character) {
  return character === 0x22;
}

export function stepBasicInputStart(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, value); };
  const pop = () => { const result = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return result; };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const logic = a => { let p = a; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; return (a & 0xa8) | (a === 0 ? 0x40 : 0) | (!(p & 1) ? 4 : 0); };
  const cp = operand => { const a = s.a, diff = a - operand, value = diff & 255; s.f = (value & 0x80) | (operand & 0x28) | (value === 0 ? 0x40 : 0) | ((a ^ operand ^ diff) & 0x10) | (((a ^ operand) & (a ^ value) & 0x80) ? 4 : 0) | 2 | (diff < 0 ? 1 : 0); };
  const swapStack = () => { const value = read(s.sp) | (read(s.sp + 1) << 8); write(s.sp,s.hl); write(s.sp + 1,s.hl >>> 8); s.hl=value; };
  switch (s.pc) {
    case 0x4b6c: cp(0x23); if (s.f & 0x40) { s.pc = 0x4b62; break; } push(s.hl); push((s.a << 8) | s.f); call(0x00d2, 0x4b75); break;
    case 0x4b75: { const af=pop(); s.a=af>>>8; s.f=af&255; s.hl=pop(); s.bc=0x4b8b; push(s.bc); s.pc=0x4b7b; break; }
    case 0x4b7b: { const prompt=hasInputPrompt(s.a); cp(0x22); s.a=0; if (!prompt) s.pc=pop(); else call(0x6636,0x4b83); break; }
    case 0x4b83: call(0x0008,0x4b84); break;
    case 0x4b85: push(s.hl); call(0x667b,0x4b89); break;
    case 0x4b89: s.hl=pop(); s.pc=pop(); break;
    case 0x4b8b: push(s.hl); call(0x00b4,0x4b8f); break;
    case 0x4b8f: s.bc=pop(); if(s.f&1){s.pc=0x63fe;break;} s.hl=(s.hl+1)&65535; s.a=read(s.hl); s.f=logic(s.a); s.hl=(s.hl-1)&65535; push(s.bc); if(s.f&0x40){s.pc=0x485a;break;} s.pc=0x4b9b; break;
    case 0x4b9b: write(s.hl,0x2c); s.pc=0x4ba4; break;
    case 0x4b9f: push(s.hl); s.hl=read(0xf6c8)|(read(0xf6c9)<<8); s.a|=0xaf; s.f=logic(s.a); s.pc=0x4ba5; break;
    case 0x4ba4: s.a=0; s.f=0x44; s.pc=0x4ba5; break;
    case 0x4ba5: write(0xf6a6,s.a); swapStack(); s.bc=0x2ccf; s.pc=0x4bac; break;
    default: throw new RangeError('Unsupported BASIC INPUT/READ entry');
  }
  return s;
}
