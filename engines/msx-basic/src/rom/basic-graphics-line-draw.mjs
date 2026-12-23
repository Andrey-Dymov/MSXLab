// BASIC $593C–$597E: prepare signed line deltas and compare their lengths.
export function stepBasicGraphicsLineDraw(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff);
  const write = (p, v) => memory.write(p & 0xffff, v & 255);
  const word = p => read(p) | (read(p + 1) << 8);
  const push = v => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, v); };
  const pop = () => { const v = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return v; };
  const writeWord = (p, v) => { write(p, v); write(p + 1, v >>> 8); };
  const call = (address, ret) => { push(ret); s.pc = address; };
  switch (s.pc) {
    case 0x593c: call(0xfef3, 0x593f); break;
    case 0x593f: call(0x010e, 0x5942); break;
    case 0x5942: call(0x5898, 0x5945); break;
    case 0x5945: call(0x010e, 0x5948); break;
    case 0x5948: call(0x5883, 0x594b); break;
    case 0x594b: if (s.f & 1) { call(0x5898, 0x594e); break; } s.pc = 0x594e;
    case 0x594e: push(s.de); push(s.hl); call(0x5871, 0x5953); break;
    case 0x5953: [s.de, s.hl] = [s.hl, s.de]; s.hl = (s.f & 1) ? 0x00ff : 0x00fc; s.pc = 0x595c;
    case 0x595c: { const previous = word(s.sp); write(s.sp, s.hl); write(s.sp + 1, s.hl >>> 8); s.hl = previous; call(0x0020, 0x595e); break; }
    case 0x595e: if (!(s.f & 1)) { s.pc = 0x5970; } else {
      writeWord(0xf92d, s.hl); s.hl = pop(); writeWord(0xf3ed, s.hl); s.hl = 0x0108; writeWord(0xf3f0, s.hl); [s.de, s.hl] = [s.hl, s.de]; s.pc = 0x597f; break;
    }
    case 0x5970: {
      const previous = word(s.sp); writeWord(s.sp, s.hl); s.hl = previous;
      writeWord(0xf3f0, s.hl); s.hl = 0x0108; writeWord(0xf3ed, s.hl);
      [s.de, s.hl] = [s.hl, s.de]; writeWord(0xf92d, s.hl); s.hl = pop(); s.pc = 0x597f; break;
    }
    default: throw new RangeError('Unsupported graphics line drawing entry');
  }
  return s;
}
