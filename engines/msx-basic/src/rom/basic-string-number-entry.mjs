// BASIC $65F5–$6610: numeric-to-string entry points and descriptor setup.
// Calls into conversion and allocation routines remain explicit boundaries.
export function stepBasicStringNumberEntry(memory, registers) {
  const s = { ...registers };
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 0xff);
  };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  switch (s.pc) {
    case 0x65f5: call(0x371e, 0x65f8); break;
    case 0x65fa: call(0x3722, 0x65fd); break;
    case 0x65ff: call(0x371a, 0x6602); break;
    case 0x6604: call(0x3425, 0x6607); break;
    case 0x65f8: case 0x65fd: case 0x6602: s.pc = 0x6607; break;
    case 0x6607: call(0x6635, 0x660a); break;
    case 0x660a: call(0x67d3, 0x660d); break;
    case 0x660d: s.bc = 0x6825; push(s.bc); s.pc = 0x6611; break;
    default: throw new RangeError('Unsupported BASIC number-to-string entry');
  }
  return s;
}
