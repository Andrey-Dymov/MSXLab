// BASIC $7E94–$7ED7: finish allocating file channels after memory comparison.
const MAX_FILES = 0xf85f, FILE_TABLE = 0xf860, NULL_BUFFER = 0xf862;
const MEMORY_TOP = 0xf672, STACK_TOP = 0xf674;

export function stepBasicChannelAllocationFinish(memory, registers) {
  const s = { ...registers };
  const read = address => memory.read(address & 0xffff);
  const write = (address, value) => memory.write(address & 0xffff, value & 0xff);
  const writeWord = (address, value) => { write(address, value); write(address + 1, value >>> 8); };
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; write(s.sp, value);
  };
  const pop = () => {
    const value = read(s.sp) | (read(s.sp + 1) << 8);
    s.sp = (s.sp + 2) & 0xffff; return value;
  };
  const addHL = operand => {
    const before = s.hl, sum = before + operand;
    s.hl = sum & 0xffff;
    s.f = (s.f & 0xc4) | ((s.hl >>> 8) & 0x28)
      | (((before & 0xfff) + (operand & 0xfff) > 0xfff) ? 0x10 : 0)
      | (sum > 0xffff ? 1 : 0);
  };
  const sub = (operand, carry = 0) => {
    const before = s.a, difference = before - operand - carry, result = difference & 0xff;
    s.f = (result & 0xa8) | (result === 0 ? 0x40 : 0)
      | ((before ^ operand ^ difference) & 0x10)
      | (((before ^ operand) & (before ^ result) & 0x80) ? 4 : 0)
      | 2 | (difference < 0 ? 1 : 0);
    s.a = result;
  };
  const inc = value => {
    const result = (value + 1) & 0xff;
    s.f = (s.f & 1) | (result & 0xa8) | (result === 0 ? 0x40 : 0)
      | ((value & 15) === 15 ? 0x10 : 0) | (value === 0x7f ? 4 : 0);
    return result;
  };
  const dec = value => {
    const result = (value - 1) & 0xff;
    s.f = (s.f & 1) | (result & 0xa8) | (result === 0 ? 0x40 : 0)
      | ((value & 15) === 0 ? 0x10 : 0) | (value === 0x80 ? 4 : 0) | 2;
    return result;
  };
  switch (s.pc) {
    case 0x7e94: s.pc = (s.f & 1) ? 0x7e97 : 0x6275; break;
    case 0x7e97: {
      const af = pop(); s.a = af >>> 8; s.f = af & 0xff; write(MAX_FILES, s.a);
      s.hl = s.de; writeWord(FILE_TABLE, s.hl);
      s.hl = (s.hl - 2) & 0xffff; writeWord(MEMORY_TOP, s.hl);
      s.bc = pop(); s.a = s.hl & 0xff; sub(s.bc & 0xff); s.hl = (s.hl & 0xff00) | s.a;
      s.a = s.hl >>> 8; sub(s.bc >>> 8, s.f & 1); s.hl = (s.a << 8) | (s.hl & 0xff);
      writeWord(STACK_TOP, s.hl); s.hl = (s.hl - 2) & 0xffff;
      s.bc = pop(); s.sp = s.hl; push(s.bc);
      s.a = read(MAX_FILES); s.hl = inc(s.a); addHL(s.hl); addHL(s.de);
      [s.de, s.hl] = [s.hl, s.de]; push(s.de); s.bc = 265; s.pc = 0x7ec2; break;
    }
    // One iteration preserves the order of writes even when table and buffer overlap.
    case 0x7ec2:
      write(s.hl, s.de); s.hl = (s.hl + 1) & 0xffff;
      write(s.hl, s.de >>> 8); s.hl = (s.hl + 1) & 0xffff;
      [s.de, s.hl] = [s.hl, s.de]; write(s.hl, 0); addHL(s.bc);
      [s.de, s.hl] = [s.hl, s.de]; s.a = dec(s.a);
      s.pc = (s.f & 0x80) ? 0x7ecf : 0x7ec2; break;
    case 0x7ecf:
      s.hl = pop(); s.bc = 9; addHL(s.bc); writeWord(NULL_BUFFER, s.hl); s.pc = pop(); break;
    default: throw new RangeError('Unsupported BASIC channel allocation finish entry');
  }
  return s;
}
