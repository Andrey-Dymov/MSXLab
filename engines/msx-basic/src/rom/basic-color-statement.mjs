// BASIC $7980–$79CB: COLOR arguments and BIOS colour-change boundary.
const FOREGROUND_AND_BACKGROUND = 0xf3e9;
const BORDER_COLOR = 0xf3eb;
const TEXT_ATTRIBUTE = 0xf3f2;

export function stepBasicColorStatement(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const pop = () => {
    const value = read(s.sp) | (read(s.sp + 1) << 8);
    s.sp = (s.sp + 2) & 0xffff; return value;
  };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const compare = operand => {
    const before = s.a, difference = before - operand, result = difference & 0xff;
    s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ difference) & 0x10)
      | (((before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | 2 | (difference < 0 ? 1 : 0);
  };
  switch (s.pc) {
    case 0x7980:
      s.bc = 0x475a; push(s.bc);
      s.de = read(FOREGROUND_AND_BACKGROUND) | (read(FOREGROUND_AND_BACKGROUND + 1) << 8);
      push(s.de); compare(0x2c);
      if (s.f & 0x40) s.pc = 0x799a; else call(0x521c, 0x7990);
      break;
    case 0x7990: case 0x79a5:
      s.de = pop(); compare(16);
      if (!(s.f & 1)) { s.pc = pop(); break; }
      if (s.pc === 0x7990) s.de = (s.de & 0xff00) | s.a;
      else s.de = (s.a << 8) | (s.de & 0xff);
      push(s.de); s.hl = (s.hl - 1) & 0xffff;
      call(0x0010, s.pc === 0x7990 ? 0x7998 : 0x79ad); break;
    case 0x7998: s.pc = (s.f & 0x40) ? 0x79bc : 0x799a; break;
    case 0x799a: call(0x0008, 0x799b); break;
    case 0x799c:
      if (s.f & 0x40) { s.pc = 0x79bc; break; }
      compare(0x2c);
      if (s.f & 0x40) s.pc = 0x79af; else call(0x521c, 0x79a5);
      break;
    case 0x79ad: s.pc = (s.f & 0x40) ? 0x79bc : 0x79af; break;
    case 0x79af: call(0x0008, 0x79b0); break;
    case 0x79b1: call(0x521c, 0x79b4); break;
    case 0x79b4:
      s.de = pop(); compare(16);
      if (!(s.f & 1)) { s.pc = pop(); break; }
      write(BORDER_COLOR, s.a); push(s.de); s.pc = 0x79bc; break;
    case 0x79bc: {
      s.de = pop(); const af = pop(); s.a = af >>> 8; s.f = af & 0xff;
      push(s.hl); [s.de, s.hl] = [s.hl, s.de];
      write(FOREGROUND_AND_BACKGROUND, s.hl);
      write(FOREGROUND_AND_BACKGROUND + 1, s.hl >>> 8);
      s.a = s.hl & 0xff; write(TEXT_ATTRIBUTE, s.a);
      call(0x0062, 0x79ca); break;
    }
    case 0x79ca: s.hl = pop(); s.pc = pop(); break;
    default: throw new RangeError('Unsupported BASIC COLOR statement entry');
  }
  return s;
}
