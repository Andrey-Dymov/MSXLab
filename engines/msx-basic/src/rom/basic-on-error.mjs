// ON ERROR GOTO $48E4–$490C. CHRGTR, SYNCHR, line parsing/search and error handling are boundaries.
// A nonzero target has already been resolved by the caller when carry is set.
export function onErrorDisposition({ resolvedTarget, targetFound, handlingError }) {
  return { handlerAddress: resolvedTarget, rethrow: !targetFound && handlingError !== 0 };
}

export function stepBasicOnError(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 255);
  const pop = () => { const value = read(s.sp) | (read(s.sp + 1) << 8); s.sp = (s.sp + 2) & 0xffff; return value; };
  const call = (address, ret) => { s.sp = (s.sp - 1) & 0xffff; write(s.sp, ret >>> 8); s.sp = (s.sp - 1) & 0xffff; write(s.sp, ret); s.pc = address; };
  const logic = a => { let p = a; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1; return (a & 0xa8) | (a === 0 ? 0x40 : 0) | (!(p & 1) ? 4 : 0); };
  const cp = b => { const a = s.a, d = a - b, v = d & 255; s.f = (v & 0x80) | (b & 0x28) | (v === 0 ? 0x40 : 0) | ((a ^ b ^ d) & 0x10) | (((a ^ b) & (a ^ v) & 0x80) ? 4 : 0) | 2 | (d < 0 ? 1 : 0); };
  switch (s.pc) {
    case 0x48e4: cp(0xa6); if (!(s.f & 0x40)) s.pc = 0x490d; else call(0x0010, 0x48e9); break;
    case 0x48e9: call(0x0008, 0x48ea); break;
    case 0x48eb: call(0x4769, 0x48ee); break;
    case 0x48ee: s.a = (s.de >>> 8) | (s.de & 255); s.f = logic(s.a); if (s.a) call(0x4293, 0x48f5); else s.pc = 0x48fb; break;
    case 0x48f5: s.de = s.bc; s.hl = pop(); s.pc = (s.f & 1) ? 0x48fb : 0x481c; break;
    case 0x48fb: {
      write(0xf6b9, s.de); write(0xf6ba, s.de >>> 8);
      if (s.f & 1) { s.pc = pop(); break; }
      const active = read(0xf6bb); const disposition = onErrorDisposition({resolvedTarget:s.de, targetFound:false, handlingError:active});
      s.a = active; s.f = logic(s.a); s.a = s.de & 255;
      if (!disposition.rethrow) { s.pc = pop(); break; }
      s.a = read(0xf414); s.de = (s.de & 0xff00) | s.a; s.pc = 0x4096; break;
    }
    default: throw new RangeError('Unsupported ON ERROR entry');
  }
  return s;
}
