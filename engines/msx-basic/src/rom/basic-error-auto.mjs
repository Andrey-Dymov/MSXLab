// ERROR and AUTO $49AA–$49E4. Numeric parsing and error handling are boundaries.
export function autoNumberSettings(startLine, increment) {
  return increment === 0 ? null : { startLine: startLine & 0xffff, increment: increment & 0xffff };
}

export function stepBasicErrorAuto(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff);
  const write = (p, v) => memory.write(p & 0xffff, v & 255);
  const word = p => read(p) | (read(p + 1) << 8);
  const store = (p, v) => { write(p, v); write(p + 1, v >>> 8); };
  const push = v => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, v); };
  const pop = () => { const v = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return v; };
  const call = (p, ret) => { push(ret); s.pc = p; };
  const logic = a => { let p = a; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; return (a & 0xa8) | (a === 0 ? 0x40 : 0) | (!(p & 1) ? 4 : 0); };
  const exchangeDEHL = () => { [s.de, s.hl] = [s.hl, s.de]; };
  switch (s.pc) {
    case 0x49aa: call(0x521c, 0x49ad); break;
    case 0x49ad:
      if (!(s.f & 0x40)) { s.pc = pop(); break; }
      s.f = logic(s.a); s.pc = s.a ? 0x406f : 0x475a; break;
    case 0x49b5:
      s.de = 10; push(s.de);
      if (s.f & 0x40) s.pc = 0x49d1; else call(0x475f, 0x49be);
      break;
    case 0x49be: {
      exchangeDEHL(); const top = word(s.sp); store(s.sp, s.hl); s.hl = top;
      if (s.f & 0x40) { s.pc = 0x49d2; break; }
      exchangeDEHL(); call(0x0008, 0x49c4); break;
    }
    case 0x49c5:
      s.de = word(0xf6ad);
      if (s.f & 0x40) s.pc = 0x49d1; else call(0x4769, 0x49ce);
      break;
    case 0x49ce: s.pc = (s.f & 0x40) ? 0x49d1 : 0x4055; break;
    case 0x49d1: exchangeDEHL(); s.pc = 0x49d2; break;
    case 0x49d2: {
      s.a = (s.hl >>> 8) | (s.hl & 255); s.f = logic(s.a);
      const settings = autoNumberSettings(word(s.sp), s.hl);
      if (!settings) { s.pc = 0x475a; break; }
      store(0xf6ad, settings.increment); write(0xf6aa, s.a);
      s.hl = pop(); store(0xf6ab, s.hl); s.bc = pop(); s.pc = 0x4134; break;
    }
    default: throw new RangeError('Unsupported BASIC ERROR/AUTO entry');
  }
  return s;
}
