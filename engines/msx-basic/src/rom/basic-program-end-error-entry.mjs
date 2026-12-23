// BASIC program-end and error entry $4039–$406E. The H_PRGE hook is external.
export function basicProgramEndDisposition({ currentLine, errorHandlerActive }) {
  return currentLine !== 0xffff && errorHandlerActive !== 0 ? 'no-resume-error' : 'end';
}

export function stepBasicProgramEndErrorEntry(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const word = address => read(address) | (read(address + 1) << 8);
  const call = (address, ret) => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, ret >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, ret); s.pc = address; };
  const parity = a => { let p = a; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; return !(p & 1); };
  const logic = (a, half = false) => (a & 0xa8) | (a === 0 ? 0x40 : 0) | (parity(a) ? 4 : 0) | (half ? 0x10 : 0);
  switch (s.pc) {
    case 0x4039: call(0xfef8, 0x403c); break;
    case 0x403c: {
      s.hl = word(0xf41c);
      const a = (s.hl >>> 8) & (s.hl & 255);
      const result = (a + 1) & 255;
      s.a = result;
      s.f = (result & 0xa8) | (result === 0 ? 0x40 : 0) | ((a & 15) === 15 ? 0x10 : 0) | (a === 0x7f ? 4 : 0);
      if (result === 0) { s.pc = 0x6401; break; }
      s.a = read(0xf6bb); s.f = logic(s.a); s.de = (s.de & 0xff00) | 21;
      s.pc = basicProgramEndDisposition({ currentLine:s.hl, errorHandlerActive:s.a }) === 'no-resume-error' ? 0x406f : 0x6401;
      break;
    }
    case 0x404f:
      s.hl = word(0xf6a3); write(0xf41c, s.hl); write(0xf41d, s.hl >>> 8);
      s.de = (s.de & 0xff00) | 2; s.bc = 0x0d1e; s.pc = 0x406f; break;
    case 0x4055: case 0x4058: case 0x405b: case 0x405e: case 0x4061: case 0x4064: case 0x4067: case 0x406a: case 0x406d: {
      const errors = {0x4055:2, 0x4058:11, 0x405b:1, 0x405e:10, 0x4061:18, 0x4064:22, 0x4067:6, 0x406a:24, 0x406d:13};
      s.de = (s.de & 0xff00) | errors[s.pc];
      if (s.pc !== 0x406d) s.bc = 0x0d1e;
      s.pc = 0x406f; break;
    }
    default: throw new RangeError('Unsupported BASIC program end/error entry');
  }
  return s;
}
