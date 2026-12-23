// BASIC $4524–$4554: initialize FOR and search for an existing loop frame.
const VARIABLE_SEARCH_MODE = 0xf6a5, END_FOR = 0xf6a1, SAVED_STACK = 0xf6b1;

export function stepBasicForStart(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const word = address => read(address) | (read(address + 1) << 8);
  const writeWord = (address, value) => { write(address, value); write(address + 1, value >>> 8); };
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const pop = () => { const value = word(s.sp); s.sp = (s.sp + 2) & 0xffff; return value; };
  const call = (address, returnAddress) => { push(returnAddress); s.pc = address; };
  const addHL = operand => {
    const before = s.hl, sum = before + operand;
    s.hl = sum & 0xffff;
    s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28)
      | (((before & 0xfff) + (operand & 0xfff) > 0xfff) ? 0x10 : 0)
      | (sum > 0xffff ? 1 : 0);
  };
  switch (s.pc) {
    case 0x4524: s.a = 0x64; write(VARIABLE_SEARCH_MODE, s.a); call(0x4880, 0x452c); break;
    case 0x452c: s.bc = pop(); push(s.hl); call(0x485b, 0x4531); break;
    case 0x4531: writeWord(END_FOR, s.hl); s.hl = 2; addHL(s.sp); s.pc = 0x4538; break;
    case 0x4538: call(0x3fe6, 0x453b); break;
    case 0x453b:
      if (!(s.f & 0x40)) { s.pc = 0x4554; break; }
      addHL(s.bc); push(s.de); s.hl = (s.hl - 1) & 0xffff;
      s.de = (read(s.hl) << 8) | (s.de & 0xff); s.hl = (s.hl - 1) & 0xffff;
      s.de = (s.de & 0xff00) | read(s.hl); s.hl = (s.hl + 2) & 0xffff;
      push(s.hl); s.hl = word(END_FOR); call(0x0020, 0x454a); break;
    case 0x454a:
      s.hl = pop(); s.de = pop();
      if (!(s.f & 0x40)) { s.pc = 0x4538; break; }
      s.de = pop(); s.sp = s.hl; writeWord(SAVED_STACK, s.hl);
      // $4553 is LD C,$D1; $4554 is also the overlapping POP DE entry.
      s.bc = (s.bc & 0xff00) | 0xd1; s.pc = 0x4555; break;
    default: throw new RangeError('Unsupported BASIC FOR start entry');
  }
  return s;
}
