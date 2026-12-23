// BASIC $58C1–$58FB: LINE BF setup and fill loop; pixel operations are BIOS calls.
export function stepBasicGraphicsBoxFill(memory, registers) {
  const s = { ...registers };
  const read = p => memory.read(p & 0xffff);
  const push = v => { s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v >>> 8); s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, v & 255); };
  const pop = () => { const v = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return v; };
  const call = (address, ret) => { push(ret); s.pc = address; };
  switch (s.pc) {
    case 0x58c1: push(s.hl); call(0x010e, 0x58c5); break;
    case 0x58c5: call(0x5898, 0x58c8); break;
    case 0x58c8: call(0x010e, 0x58cb); break;
    case 0x58cb: call(0x5883, 0x58ce); break;
    case 0x58ce: if (s.f & 1) { call(0x588e, 0x58d1); break; } s.pc = 0x58d1;
    case 0x58d1: s.hl = (s.hl + 1) & 0xffff; push(s.hl); call(0x5871, 0x58d6); break;
    case 0x58d6: if (s.f & 1) { call(0x589b, 0x58d9); break; } s.pc = 0x58d9;
    case 0x58d9: s.hl = (s.hl + 1) & 0xffff; push(s.hl); call(0x0111, 0x58de); break;
    case 0x58de: s.de = pop(); s.bc = pop(); s.pc = 0x58e0; break;
    case 0x58e0: push(s.de); push(s.bc); s.pc = 0x58e2;
    case 0x58e2: call(0x0114, 0x58e5); break;
    case 0x58e5: push((s.a << 8) | s.f); push(s.hl); [s.de, s.hl] = [s.hl, s.de]; call(0x0123, 0x58eb); break;
    case 0x58eb: s.hl = pop(); { const af = pop(); s.a = af >>> 8; s.f = af & 255; } call(0x0117, 0x58f0); break;
    case 0x58f0: call(0x0108, 0x58f3); break;
    case 0x58f3: {
      s.bc = (pop() - 1) & 0xffff; s.de = pop(); s.a = (s.bc >>> 8) | (s.bc & 255);
      let parity = s.a; parity ^= parity >>> 4; parity ^= parity >>> 2; parity ^= parity >>> 1;
      s.f = (s.a & 0xa8) | (s.a === 0 ? 0x40 : 0) | (!(parity & 1) ? 4 : 0);
      if (s.a) s.pc = 0x58e0;
      else { s.hl = pop(); s.pc = pop(); }
      break;
    }
    default: throw new RangeError('Unsupported graphics box fill entry');
  }
  return s;
}
