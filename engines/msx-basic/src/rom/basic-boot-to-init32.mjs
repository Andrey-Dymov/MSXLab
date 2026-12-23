import { continueBasicExpression } from './basic-expression-flow.mjs';
import { executeInifnk } from '../core/bios-inifnk.mjs';
import { executeDcompr } from '../core/bios-dcompr.mjs';
import { executeBiosInitio } from '../core/bios-initio.mjs';

// Continue the original BASIC startup from $7C76 up to (but not including)
// BIOS INIT32. Slot configuration, mapped memory and I/O belong to the caller.
// A call may return to the same PC while the RAM probe makes progress, so a
// bounded iteration count is used instead of treating equal PCs as a failure.
export function bootBasicToInit32(memory, registers, ports, { maxSteps = 30000 } = {}) {
  if (registers?.pc !== 0x7c76) throw new RangeError('Expected BASIC startup at $7C76');
  if (!Number.isSafeInteger(maxSteps) || maxSteps < 1) throw new RangeError('Invalid BASIC boot step limit');
  let state = { ...registers };
  for (let i = 0; i < maxSteps; i++) {
    state = continueBasicExpression(memory, state, { stopAt: [0x003e, 0x0020, 0x003b, 0x006f] });
    switch (state.pc) {
      case 0x7d60: break;
      case 0x003e: state = executeInifnk(memory, state); break;
      case 0x0020: state = executeDcompr(memory, state); break;
      case 0x003b: state = executeBiosInitio(memory, state, ports); break;
      case 0x006f: return state;
      default: throw new Error(`Unsupported BASIC boot boundary $${state.pc.toString(16).padStart(4, '0').toUpperCase()}`);
    }
  }
  throw new Error(`BASIC boot exceeded ${maxSteps} steps`);
}
