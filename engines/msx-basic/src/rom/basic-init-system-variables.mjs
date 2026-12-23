// BASIC $7C8F–$7C9F: save BOTTOM, initialize system variables, call INIFNK.
// Memory and slot mapping must already provide the BASIC ROM and writable RAM.
const BOTTOM = 0xfc48;
const SYSTEM_DEFAULTS_ROM = 0x7f27;
const SYSTEM_VARIABLES = 0xf380;
const SYSTEM_DEFAULTS_LENGTH = 0x90;

export function stepBasicInitSystemVariables(memory, registers) {
  if (registers.pc !== 0x7c8f) throw new RangeError('Unsupported BASIC system-variable initialization entry');
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  write(BOTTOM, s.hl); write(BOTTOM + 1, s.hl >>> 8);
  s.bc = SYSTEM_DEFAULTS_LENGTH; s.de = SYSTEM_VARIABLES; s.hl = SYSTEM_DEFAULTS_ROM;
  // Match sequential Z80 LDIR, not a bulk copy: reads see any prior writes.
  do {
    write(s.de, read(s.hl));
    s.hl = (s.hl + 1) & 0xffff; s.de = (s.de + 1) & 0xffff; s.bc = (s.bc - 1) & 0xffff;
    // WebMSX preserves S/Z/C and clears undocumented bits 3/5 on LDIR.
    s.f = (s.f & 0xc1) | (s.bc ? 4 : 0);
  } while (s.bc);
  s.sp = (s.sp - 1) & 0xffff; write(s.sp, 0x7c);
  s.sp = (s.sp - 1) & 0xffff; write(s.sp, 0xa0);
  s.pc = 0x003e;
  return s;
}
