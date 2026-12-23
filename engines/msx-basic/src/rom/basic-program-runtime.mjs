// Runtime continuation for the verified RUN/GOSUB/RETURN path. The caller
// owns the memory, initial registers, input processing, and BIOS services.
import { continueBasicExpression } from './basic-expression-flow.mjs';
import { stepBasicRunGosubStart } from './basic-run-gosub-start.mjs';
import { stepBasicReturn } from './basic-return.mjs';

export class BasicRuntimeBoundaryError extends Error {
  constructor(pc, state) {
    super(`Unsupported BASIC runtime boundary $${pc.toString(16).padStart(4, '0').toUpperCase()}`);
    this.name = 'BasicRuntimeBoundaryError';
    this.pc = pc;
    this.state = { ...state };
  }
}

// onBios receives the exact entry state and must return the updated state.
// This function never silently replaces BIOS with a mock.
export function runBasicProgram(memory, initialState, { onBios, maxSteps = 10000 } = {}) {
  let state = { ...initialState };
  const word = p => memory.read(p & 0xffff) | (memory.read((p + 1) & 0xffff) << 8);
  for (let i = 0; i < maxSteps; i++) {
    state = continueBasicExpression(memory, state, { stopAt: [0x00ba, 0x0020, 0x47b2, 0x4821, 0x4055, 0x406f, 0x6275, 0x7304] });
    if (state.pc === 0x7304 && word(state.sp) === 0x6417) return state;
    if (state.pc === 0x47b2) { state = stepBasicRunGosubStart(memory, state); continue; }
    if (state.pc === 0x4821) { state = stepBasicReturn(memory, state); continue; }
    if ((state.pc === 0x00ba || state.pc === 0x0020) && typeof onBios === 'function') {
      const next = onBios(state.pc, { ...state }, memory);
      if (!next || next.pc === state.pc) throw new BasicRuntimeBoundaryError(state.pc, state);
      state = next;
      continue;
    }
    throw new BasicRuntimeBoundaryError(state.pc, state);
  }
  throw new Error(`BASIC runtime exceeded ${maxSteps} steps`);
}
