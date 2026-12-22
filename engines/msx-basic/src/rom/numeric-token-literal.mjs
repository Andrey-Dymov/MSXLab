// BASIC ROM entries $469A and $469F, including their shared stack return.
export function saveNumericTokenLiteral(memory, registers, { saveTextPointer = false } = {}) {
  const state = { ...registers };
  for (const [name, max] of [['a', 255], ['f', 255], ['hl', 65535], ['sp', 65535]]) {
    if (!Number.isInteger(state[name]) || state[name] < 0 || state[name] > max) throw new RangeError(`${name} out of range`);
  }
  const readWord = p => memory.read(p & 65535) | (memory.read((p + 1) & 65535) << 8);
  const writeWord = (p, value) => { memory.write(p & 65535, value & 255); memory.write((p + 1) & 65535, value >>> 8); };
  if (saveTextPointer) { writeWord(0xf666, state.hl); state.hl &= 255; }
  state.hl = (state.hl & 0xff00) | state.a;
  writeWord(0xf66a, state.hl);
  memory.write(0xf669, 2);
  state.hl = 0x46e6;
  state.a = readWord(state.sp) >>> 8;
  state.sp = (state.sp + 2) & 65535;
  let bits = state.a, odd = 0;
  while (bits) { odd ^= bits & 1; bits >>>= 1; }
  state.f = (state.a & 0xa8) | (state.a === 0 ? 0x40 : 0) | (odd ? 0 : 4);
  state.pc = readWord(state.sp);
  state.sp = (state.sp + 2) & 65535;
  return state;
}
