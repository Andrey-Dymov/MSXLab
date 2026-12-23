// BASIC $59F4–$5A37: prepare PAINT spans and select the next direction.
export function stepBasicGraphicsPaintDirection(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff), word = p => read(p) | (read(p + 1) << 8);
  const push = v => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v & 255); };
  const pop = () => { const v = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return v; };
  const call = (address, ret) => { push(ret); s.pc = address; };
  const logic = a => { let p = a; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; return (a & 0xa8) | (a === 0 ? 0x40 : 0) | (!(p & 1) ? 4 : 0); };
  switch (s.pc) {
    case 0x59f4: push(s.hl); call(0x5aed, 0x59f8); break;
    case 0x59f8: {
      s.de = pop(); const a = s.hl, sum = a + s.de; s.hl = sum & 0xffff;
      s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28) | (((a & 0xfff) + (s.de & 0xfff) > 0xfff) ? 0x10 : 0) | (sum > 0xffff ? 1 : 0);
      [s.de, s.hl] = [s.hl, s.de]; s.a = 0; s.f = 0x44; call(0x5ace, 0x59ff); break;
    }
    case 0x59ff: s.a = 0x40; call(0x5ace, 0x5a04); break;
    case 0x5a04: s.bc = 0xc000 | (s.bc & 255); s.pc = 0x5a26; break;
    case 0x5a08: s.hl = pop(); s.pc = pop(); break;
    case 0x5a0a: call(0x00bd, 0x5a0d); break;
    case 0x5a0d: s.a = read(0xf94a); s.f = logic(s.a); if (s.a) { s.hl = word(0xf94b); push(s.hl); s.hl = word(0xf949); push(s.hl); s.hl = word(0xf94d); push(s.hl); } s.pc = 0x5a1f; break;
    case 0x5a1f: s.de = pop(); s.bc = pop(); s.hl = pop(); s.a = s.bc & 255; call(0x0117, 0x5a26); break;
    case 0x5a26: {
      s.a = s.bc >>> 8; memory.write(0xf953, s.a); const a = s.a, sum = a + a; s.a = sum & 255;
      s.f = (s.a & 0xa8) | (s.a === 0 ? 0x40 : 0) | (((a & 15) * 2 > 15) ? 0x10 : 0) | (((~(a ^ a) & (a ^ s.a)) & 0x80) ? 4 : 0) | (sum > 255 ? 1 : 0);
      if (!s.a) { s.pc = 0x5a08; break; }
      push(s.de); if (s.f & 1) call(0x0105, 0x5a33); else call(0x010b, 0x5a38); break;
    }
    case 0x5a33: s.pc = 0x5a38; break;
    default: throw new RangeError('Unsupported graphics PAINT direction entry');
  }
  return s;
}
