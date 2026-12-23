// Runtime continuation for the verified RUN/GOSUB/RETURN path. The caller
// owns the memory, initial registers, input processing, and BIOS services.
import { continueBasicExpression } from './basic-expression-flow.mjs';
import { stepBasicRunGosubStart } from './basic-run-gosub-start.mjs';
import { stepBasicReturn } from './basic-return.mjs';
import { processBasicInputLine, processBasicInputLineToDirectBios } from './basic-input-line-flow.mjs';
import { dispatchBasicDirectInput } from './basic-direct-dispatch-flow.mjs';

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
export function runBasicProgram(memory, initialState, { onBios, maxSteps = 10000, continueUnhandledErrors = false } = {}) {
  let state = { ...initialState };
  const word = p => memory.read(p & 0xffff) | (memory.read((p + 1) & 0xffff) << 8);
  for (let i = 0; i < maxSteps; i++) {
    state = continueBasicExpression(memory, state, { stopAt: [0x00ba, 0x0020, 0x0028, 0x0018, 0x014a, 0x00d2, 0x0047, 0x004a, 0x004d, 0x005f, 0x0093, 0x009c, 0x009f, 0x00d5, 0x00d8, 0x47b2, 0x4821, 0x4055, ...(word(0xf6b9) === 0 && !continueUnhandledErrors ? [0x406f] : []), ...(continueUnhandledErrors ? [0x4134] : []), 0x6275, 0x7304] });
    if (continueUnhandledErrors && [0x4134].includes(state.pc)) return state;
    if (state.pc === 0x7304 && word(state.sp) === 0x6417) return state;
    if (state.pc === 0x47b2) { state = stepBasicRunGosubStart(memory, state); continue; }
    if (state.pc === 0x4821) { state = stepBasicReturn(memory, state); continue; }
    if (([0x00ba, 0x0020, 0x0028, 0x0018, 0x014a, 0x00d2, 0x0047, 0x004a, 0x004d, 0x005f, 0x0093, 0x009c, 0x009f, 0x00d5, 0x00d8].includes(state.pc)) && typeof onBios === 'function') {
      const next = onBios(state.pc, { ...state }, memory);
      if (!next || next.pc === state.pc) throw new BasicRuntimeBoundaryError(state.pc, state);
      state = next;
      continue;
    }
    throw new BasicRuntimeBoundaryError(state.pc, state);
  }
  throw new Error(`BASIC runtime exceeded ${maxSteps} steps`);
}

// The caller prepares BASIC RAM, hooks, stack return address and registers.
// This helper supplies only the input bytes and the ROM input entry point.
export function loadBasicSourceLine(memory, text, registers, { bufferAddress, capacity = 255 } = {}) {
  const state = prepareInput(memory, text, registers, bufferAddress, capacity);
  const result = processBasicInputLine(memory, state);
  if (result.pc !== 0x4134) throw new BasicRuntimeBoundaryError(result.pc, result);
  return result;
}

// Enter a literal RUN through the same ROM input path. ISFLIO and later BIOS
// calls are explicit callbacks, while the caller remains responsible for
// preparing BASIC RAM, stack and initial registers before invocation.
export function runBasicSource(memory, registers, { bufferAddress, capacity = 255, onBios, maxSteps, continueUnhandledErrors = false } = {}) {
  let state = prepareInput(memory, 'RUN', registers, bufferAddress, capacity);
  state = processBasicInputLineToDirectBios(memory, state);
  if (state.pc !== 0x014a || typeof onBios !== 'function') throw new BasicRuntimeBoundaryError(state.pc, state);
  const next = onBios(state.pc, { ...state }, memory);
  if (!next || next.pc === state.pc) throw new BasicRuntimeBoundaryError(state.pc, state);
  state = dispatchBasicDirectInput(memory, next);
  state = continueBasicExpression(memory, state, { stopAt: [0x479e] });
  if (state.pc !== 0x479e) throw new BasicRuntimeBoundaryError(state.pc, state);
  return runBasicProgram(memory, state, { onBios, maxSteps, continueUnhandledErrors });
}

function prepareInput(memory, text, registers, bufferAddress, capacity) {
  if (!Number.isInteger(bufferAddress) || bufferAddress < 1 || bufferAddress + capacity > 0x10000 || !Number.isInteger(capacity) || capacity < 1)
    throw new RangeError('Invalid BASIC input buffer');
  if (typeof text !== 'string' || text.length >= capacity || [...text].some(c => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) > 0x7e))
    throw new RangeError('BASIC input must fit the buffer and contain printable ASCII');
  memory.write(bufferAddress - 1, 0);
  for (let i = 0; i < text.length; i++) memory.write(bufferAddress + i, text.charCodeAt(i));
  memory.write(bufferAddress + text.length, 0);
  return { ...registers, pc: 0x4173, hl: bufferAddress - 1 };
}
