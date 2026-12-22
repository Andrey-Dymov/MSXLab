// BASIC continuations reached after a machine hook has already returned.
// This does not execute H_GETP or H_SETF; their state changes belong to the machine.
export function resumeFileChannelAfterHook(memory, registers) {
  const state = { ...registers };
  if (!Number.isInteger(state.sp) || state.sp < 0 || state.sp > 0xffff) throw new RangeError('sp out of range');
  if (state.pc === 0x6a96) {
    state.pc = 0x6e80; // JP internal error when H_GETP unexpectedly returns
  } else if (state.pc === 0x6ab6) {
    state.pc = memory.read(state.sp) | (memory.read((state.sp + 1) & 0xffff) << 8);
    state.sp = (state.sp + 2) & 0xffff;
  } else {
    throw new RangeError('Unsupported file hook continuation');
  }
  return state;
}
