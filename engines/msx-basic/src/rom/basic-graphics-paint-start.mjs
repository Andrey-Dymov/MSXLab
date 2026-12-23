// BASIC $59C5–$59F3: parse PAINT operands and start flood-fill search.
export function stepBasicGraphicsPaintStart(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff);
  const push = v => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v & 255); };
  const pop = () => { const v = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return v; };
  const call = (address, ret) => { push(ret); s.pc = address; };
  switch (s.pc) {
    case 0x59c5: call(0x579c, 0x59c8); break;
    case 0x59c8: push(s.bc); push(s.de); call(0x584d, 0x59cd); break;
    case 0x59cd: s.a = read(0xf3f2); s.de = (s.de & 0xff00) | s.a; s.hl = (s.hl - 1) & 0xffff; call(0x0010, 0x59d3); break;
    case 0x59d3: if (s.f & 0x40) { s.pc = 0x59da; } else { call(0x0008, 0x59d6); break; }
    case 0x59da: s.a = s.de & 255; call(0x0129, 0x59de); break;
    case 0x59d7: call(0x521c, 0x59da); break;
    case 0x59de: if (s.f & 1) { s.pc = 0x475a; break; } s.de = pop(); s.bc = pop(); push(s.hl); call(0x5e91, 0x59e7); break;
    case 0x59e7: call(0x0111, 0x59ea); break;
    case 0x59ea: s.de = 1; s.bc &= 0xff; call(0x5adc, 0x59f2); break;
    case 0x59f2: s.pc = (s.f & 0x40) ? 0x5a08 : 0x59f4; break;
    default: throw new RangeError('Unsupported graphics PAINT entry');
  }
  return s;
}
