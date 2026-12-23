import { createWebMsxDevicePorts } from './webmsx-device-ports.mjs';
import { beginBiosVdpRegisterWrite } from './bios-vdp-register-write.mjs';
import { enterBiosVdpInterruptBoundary } from './bios-vdp-ei.mjs';
import { resumeBiosScreenRegisterWrite } from './bios-screen-shadow.mjs';

// WRTVDP ($0047 -> $057F): use the translated port writes and shadow update.
// This synchronous callback does not deliver an interrupt after EI. The host
// must only use it while interrupt delivery is externally suppressed.
export function createWebMsxVdpRegisterBiosHandler(machine, { bus, onUnhandled } = {}) {
  if (onUnhandled !== undefined && typeof onUnhandled !== 'function') throw new TypeError('Expected an onUnhandled BIOS callback');
  const ports = createWebMsxDevicePorts(machine, { bus });
  return (pc, state, memory) => {
    if (!state || state.pc !== pc) throw new RangeError('BIOS entry and state PC must match');
    if (pc !== 0x0047) {
      if (onUnhandled) return onUnhandled(pc, state, memory);
      throw new RangeError(`Unsupported BIOS entry $${pc.toString(16).padStart(4, '0').toUpperCase()}`);
    }
    let next = beginBiosVdpRegisterWrite({ ...state, pc: 0x057f }, ports);
    next = enterBiosVdpInterruptBoundary(memory, next);
    return resumeBiosScreenRegisterWrite(memory, next);
  };
}
