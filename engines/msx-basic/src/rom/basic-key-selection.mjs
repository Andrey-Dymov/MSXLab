// BASIC $78A6–$78D6: KEY ON/OFF, trap dispatch and function-key selection.
const FUNCTION_KEY_STRINGS = 0xf87f;

// Documented KEY numbers are 1..10; each string has a 16-byte slot.
export function functionKeyStorageSlot(keyNumber) {
  if (!Number.isInteger(keyNumber) || keyNumber < 1 || keyNumber > 10)
    throw new RangeError('Function key number must be 1..10');
  return FUNCTION_KEY_STRINGS + (keyNumber - 1) * 16;
}

export function stepBasicKeySelection(memory, registers) {
  const s = { ...registers };
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const compare = operand => {
    const before = s.a, difference = before - operand, result = difference & 0xff;
    s.f = (result & 0x80) | (operand & 0x28) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ difference) & 0x10)
      | (((before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | 2 | (difference < 0 ? 1 : 0);
  };
  const addHL = operand => {
    const before = s.hl, sum = before + operand;
    s.hl = sum & 0xffff;
    s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28)
      | (((before & 0xfff) + (operand & 0xfff) > 0xfff) ? 0x10 : 0)
      | (sum > 0xffff ? 1 : 0);
  };
  switch (s.pc) {
    case 0x78a6: call(0x0010, 0x78a7); break;
    case 0x78a7: s.pc = 0x00cf; break;
    case 0x78aa: call(0x0010, 0x78ab); break;
    case 0x78ab: s.pc = 0x00cc; break;
    case 0x78ae:
      compare(0x28); if (s.f & 0x40) { s.pc = 0x77d4; break; }
      compare(0x95); if (s.f & 0x40) { s.pc = 0x78a6; break; }
      compare(0xeb); if (s.f & 0x40) { s.pc = 0x78aa; break; }
      call(0x521c, 0x78be); break;
    case 0x78be: {
      const before = s.a, value = (before - 1) & 0xff;
      s.f = (s.f & 1) | (value & 0xa8) | (value === 0 ? 0x40 : 0)
        | ((before & 0x0f) === 0 ? 0x10 : 0) | (before === 0x80 ? 4 : 0) | 2;
      s.a = value; compare(10);
      if (!(s.f & 1)) { s.pc = 0x475a; break; }
      [s.de, s.hl] = [s.hl, s.de]; s.hl = s.a;
      for (let i = 0; i < 4; i++) addHL(s.hl);
      s.bc = FUNCTION_KEY_STRINGS; addHL(s.bc);
      push(s.hl); [s.de, s.hl] = [s.hl, s.de];
      call(0x0008, 0x78d3); break;
    }
    case 0x78d4: call(0x4c64, 0x78d7); break;
    default: throw new RangeError('Unsupported BASIC KEY selection entry');
  }
  return s;
}
