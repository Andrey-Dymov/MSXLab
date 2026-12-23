import { createWebMsxDevicePorts } from './webmsx-device-ports.mjs';
import { executeBiosVram } from './bios-vram.mjs';

// onBios callback for runBasicProgram/runBasicSource. The host owns the
// WebMSX machine, its clock and any services other than RDVRM/WRTVRM.
export function createWebMsxVramBiosHandler(machine, { bus, onUnhandled } = {}) {
  if (onUnhandled !== undefined && typeof onUnhandled !== 'function') throw new TypeError('Expected an onUnhandled BIOS callback');
  const ports = createWebMsxDevicePorts(machine, { bus });
  return (pc, state, memory) => {
    if (!state || state.pc !== pc) throw new RangeError('BIOS entry and state PC must match');
    if (pc === 0x004a || pc === 0x004d) return executeBiosVram(memory, state, ports);
    if (onUnhandled) return onUnhandled(pc, state, memory);
    throw new RangeError(`Unsupported BIOS entry $${pc.toString(16).padStart(4, '0').toUpperCase()}`);
  };
}
