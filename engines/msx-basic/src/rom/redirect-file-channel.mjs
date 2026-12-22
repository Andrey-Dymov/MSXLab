import { getFileChannel } from './file-channel.mjs';

// BASIC $6AAA–$6AB5. Stops before the machine hooks or an error handler.
export function redirectFileChannel(memory, registers) {
  const state = { ...registers };
  if (!Number.isInteger(state.sp) || state.sp < 0 || state.sp > 0xffff) throw new RangeError('sp out of range');
  const push = value => {
    state.sp = (state.sp - 1) & 0xffff; memory.write(state.sp, value >>> 8);
    state.sp = (state.sp - 1) & 0xffff; memory.write(state.sp, value & 0xff);
  };
  push(0x6aad);
  Object.assign(state, getFileChannel(memory, state));
  if (state.pc !== 0x6aad) return state; // error or disk hook owns the continuation
  if (state.f & 0x40) { state.pc = 0x6e77; return state; }
  memory.write(0xf864, state.hl & 0xff);
  memory.write(0xf865, state.hl >>> 8);
  push(0x6ab6);
  state.pc = 0xfe53;
  return state;
}
