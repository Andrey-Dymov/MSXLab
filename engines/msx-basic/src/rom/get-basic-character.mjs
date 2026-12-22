import { numericTokenCharacter } from './numeric-token-character.mjs';

// MSX BASIC $4666/$466A. The H_CHRG hook is supplied by the machine environment.
// This models the 64 KiB memory interface and the Z80 stack, including residual writes.
export function getBasicCharacter(memory, registers, { advance = false, onCharacterHook, maxSteps = 65536 } = {}) {
  const state = { ...registers };
  for (const [name, max] of [['hl', 0xffff], ['sp', 0xffff], ['bc', 0xffff], ['de', 0xffff], ['a', 0xff], ['f', 0xff]]) {
    if (!Number.isInteger(state[name]) || state[name] < 0 || state[name] > max) throw new RangeError(`${name} out of range`);
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1) throw new RangeError('maxSteps must be positive');
  const wrap = value => value & 0xffff;
  const readWord = address => memory.read(wrap(address)) | (memory.read(wrap(address + 1)) << 8);
  const writeWord = (address, value) => { memory.write(wrap(address), value & 0xff); memory.write(wrap(address + 1), value >>> 8); };
  const push = value => { state.sp = wrap(state.sp - 2); writeWord(state.sp, value); };
  const pop = () => { const value = readWord(state.sp); state.sp = wrap(state.sp + 2); return value; };
  const orFlags = value => {
    let bits = value, parity = 0;
    while (bits) { parity ^= bits & 1; bits >>>= 1; }
    return (value & 0xa8) | (value === 0 ? 0x40 : 0) | (parity ? 0 : 4);
  };
  const compareFlags = (value, operand) => {
    const diff = value - operand;
    return (diff & 0x80) | (operand & 0x28) | (diff === 0 ? 0x40 : 0)
      | (((value ^ operand ^ diff) & 0x10) ? 0x10 : 0)
      | (((value ^ operand) & (value ^ diff) & 0x80) ? 4 : 0) | 2 | (diff < 0 ? 1 : 0);
  };
  const finish = () => ({ ...state, pc: pop(), sp: state.sp });
  const next = () => {
    push(0x4669);
    if (onCharacterHook) onCharacterHook(memory, state);
    else if (memory.read(0xff48) !== 0xc9) throw new Error('H_CHRG requires a machine hook');
    const destination = pop();
    if (destination !== 0x4669) throw new Error('H_CHRG changed its return address');
    state.hl = wrap(state.hl + 1);
  };
  if (advance) next();
  for (let steps = 0; steps < maxSteps; steps++) {
    let a = memory.read(state.hl);
    state.a = a;
    state.f = compareFlags(a, 0x3a);
    if (a >= 0x3a) return finish();
    state.f = compareFlags(a, 0x20);
    if (a === 0x20) { next(); continue; }
    if (a > 0x20) { Object.assign(state, numericTokenCharacter(a)); return finish(); }
    state.f = orFlags(a);
    if (a === 0) return finish();
    if (a < 0x0b) {
      if (a >= 9) { next(); continue; }
      Object.assign(state, numericTokenCharacter(a));
      return finish();
    }
    if (a === 0x1e) { state.a = memory.read(0xf668); state.f = orFlags(state.a); return finish(); }
    state.f = compareFlags(a, 0x10);
    if (a === 0x10) { state.hl = readWord(0xf666); continue; }
    push((a << 8) | state.f);
    state.hl = wrap(state.hl + 1);
    memory.write(0xf668, a);
    if (a >= 0x1c) {
      const count = (a - 0x1c + 1) * 2;
      memory.write(0xf669, count);
      push(state.de);
      push(state.bc);
      push(0x46cf);
      for (let i = 0; i < count; i++) memory.write(wrap(0xf66a + i), memory.read(wrap(state.hl + i)));
      state.hl = wrap(state.hl + count);
      if (pop() !== 0x46cf) throw new Error('Copy changed return address');
      state.bc = pop();
      state.de = pop();
      writeWord(0xf666, state.hl);
    } else {
      let value;
      if (a >= 0x11) value = a - 0x11;
      else if (a === 0x0f) { value = memory.read(state.hl); state.hl = wrap(state.hl + 1); }
      else { value = readWord(state.hl); state.hl = wrap(state.hl + 2); }
      writeWord(0xf666, state.hl);
      writeWord(0xf66a, value);
      memory.write(0xf669, 2);
    }
    state.a = pop() >>> 8;
    state.hl = 0x46e6;
    state.f = orFlags(state.a);
    return finish();
  }
  throw new Error('BASIC character scan exceeded maxSteps');
}
