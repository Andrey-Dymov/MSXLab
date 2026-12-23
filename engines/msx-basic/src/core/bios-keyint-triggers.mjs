// PAL MSX1 BIOS IRQ $0C99–$0CB9. External joystick and keyboard
// routines execute at their real CALL boundaries; they own device effects.
export function stepBiosKeyInterruptTriggers(memory, registers) {
  const s = { ...registers };
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 255);
  };
  const pop = () => {
    const value = memory.read(s.sp) | (memory.read((s.sp + 1) & 0xffff) << 8);
    s.sp = (s.sp + 2) & 0xffff; return value;
  };
  const flags = (value, half = false) => {
    let p = value; p ^= p >>> 4; p ^= p >>> 2; p ^= p >>> 1;
    return (value & 0xa8) | (value === 0 ? 0x40 : 0) | (half ? 0x10 : 0) | (!(p & 1) ? 4 : 0);
  };
  switch (s.pc) {
    case 0x0c99: push(0x0c9c); s.pc = 0x120c; return s;
    case 0x0c9c:
      s.a &= 0x30; s.f = flags(s.a, true); push((s.a << 8) | s.f);
      s.a = 1; push(0x0ca4); s.pc = 0x120c; return s;
    case 0x0ca4: {
      s.a &= 0x30; s.f = flags(s.a, true);
      for (let i = 0; i < 2; i++) {
        const carry = s.a >>> 7; s.a = ((s.a << 1) | carry) & 255;
        s.f = (s.f & 0xc4) | (s.a & 0x28) | carry;
      }
      s.bc = pop(); s.a |= s.bc >>> 8; s.f = flags(s.a);
      push((s.a << 8) | s.f); push(0x0cae); s.pc = 0x1226; return s;
    }
    case 0x0cae: {
      s.a &= 1; s.f = flags(s.a, true); s.bc = pop();
      s.a |= s.bc >>> 8; s.f = flags(s.a);
      s.bc = (s.bc & 0xff00) | s.a; s.hl = 0xf3e8;
      s.a ^= memory.read(s.hl); s.f = flags(s.a);
      s.a &= memory.read(s.hl); s.f = flags(s.a, true);
      memory.write(s.hl, s.bc & 255); s.bc = (s.bc & 0xff00) | s.a;
      s.pc = 0x0cba; return s;
    }
    default: throw new RangeError('Expected BIOS IRQ trigger continuation');
  }
}
