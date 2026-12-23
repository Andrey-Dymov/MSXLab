// BASIC $785C–$786B: store the event handler address in TRPTBL.
const TRAP_HANDLER_TABLE = 0xfc4d;

// The original 8-bit index arithmetic wraps before the table base is added.
export function eventHandlerAddressSlot(eventIndex) {
  return TRAP_HANDLER_TABLE + ((eventIndex * 3) & 0xff);
}

export function stepBasicEventHandlerAddress(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const pop = () => {
    const value = read(s.sp) | (read(s.sp + 1) << 8);
    s.sp = (s.sp + 2) & 0xffff;
    return value;
  };
  const addA = operand => {
    const before = s.a, sum = before + operand, result = sum & 0xff;
    s.f = (result & 0xa8) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ sum) & 0x10)
      | ((~(before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | (sum > 0xff ? 1 : 0);
    s.a = result;
  };
  switch (s.pc) {
    case 0x785c: {
      push(s.hl);
      const eventIndex = s.a;
      addA(s.a); addA(eventIndex);
      s.bc = TRAP_HANDLER_TABLE;
      const before = s.a, sum = before + s.bc;
      s.hl = eventHandlerAddressSlot(eventIndex);
      s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28)
        | (((before & 0xfff) + (s.bc & 0xfff) > 0xfff) ? 0x10 : 0)
        | (sum > 0xffff ? 1 : 0);
      write(s.hl, s.de); s.hl = (s.hl + 1) & 0xffff; write(s.hl, s.de >>> 8);
      s.hl = pop(); s.pc = 0x786b;
      break;
    }
    case 0x786b: s.pc = pop(); break;
    default: throw new RangeError('Unsupported BASIC event handler entry');
  }
  return s;
}
