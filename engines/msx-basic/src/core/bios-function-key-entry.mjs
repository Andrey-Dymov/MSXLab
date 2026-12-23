// PAL BIOS FNKSB $0B26–$0B33 and display mode check $0B9C–$0BA4.
// H.DSPF at $FDB3 is external: call once at $0B26, execute the hook,
// then resume at $0B2E. Stops before building the function-key line.
const parity = x => { x ^= x >>> 4; x ^= x >>> 2; x ^= x >>> 1; return !(x & 1); };
export function stepBiosFunctionKeyEntry(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), write = (p,v) => memory.write(p & 0xffff,v & 255);
  const pop = () => { const v = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return v; };
  const push = v => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, v); };
  if (s.pc === 0x0b26) {
    s.a = read(0xf3de);
    s.f = (s.a & 0xa8) | 0x10 | (s.a === 0 ? 0x40 : 0) | (parity(s.a) ? 4 : 0);
    s.pc = s.a ? 0x0b2b : pop();
  } else if (s.pc === 0x0b2b) {
    push(0x0b2e); s.pc = 0xfdb3;
  } else if (s.pc === 0x0b2e) {
    s.a = 0xff; push(0x0b33); write(0xf3de, s.a);
    s.a = read(0xfcaf);
    const d = s.a - 2, v = d & 255;
    s.f = (v & 0x80) | (v === 0 ? 0x40 : 0) | ((s.a ^ 2 ^ v) & 0x10) | (((s.a ^ 2) & (s.a ^ v) & 0x80) ? 4 : 0) | 2 | (d < 0 ? 1 : 0);
    s.pc = pop();
    if (s.pc === 0x0b33) s.pc = (s.f & 1) ? 0x0b34 : pop();
  } else throw new RangeError('Expected FNKSB or display-mode continuation');
  return s;
}
