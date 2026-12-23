import { enterBiosKeyInterrupt } from './bios-keyint-entry.mjs';
import { dispatchBiosKeyInterrupt } from './bios-keyint-status.mjs';
import { stepBiosKeyInterruptTimer } from './bios-keyint-timer.mjs';
import { executeBiosPlayInterrupt } from './bios-play-interrupt.mjs';
import { returnBiosKeyInterrupt } from './bios-keyint-return.mjs';
import { stepBiosKeyInterruptScanCounter } from './bios-keyint-scan-counter.mjs';
import { stepBiosKeyInterruptTriggers } from './bios-keyint-triggers.mjs';
import { stepBiosKeyInterruptTriggerEvents } from './bios-keyint-trigger-events.mjs';
import { scanBiosKeyboardMatrix } from './bios-keyboard-matrix-scan.mjs';

// Resume a PAL BIOS KEYINT path until it returns or reaches an unimplemented
// external service. The caller must execute hooks and event/keyboard handlers,
// and supply the real status-port read and PSG bus. This does not schedule IRQs.
export function executeBiosKeyInterrupt(memory, registers, { readStatus, ports, keyboardPorts, scanCounter = false, triggerInputs = false, triggerEvents = false, maxSteps = 32 } = {}) {
  let state = { ...registers };
  for (let n = 0; n < maxSteps; n++) {
    switch (state.pc) {
      case 0x0038: case 0x0c3c: state = enterBiosKeyInterrupt(memory, state); break;
      case 0x0c4d:
        if (typeof readStatus !== 'function') return { state, boundary: 'vdp-status' };
        state = dispatchBiosKeyInterrupt(memory, state, readStatus); break;
      case 0x0c56: case 0x0c62: case 0x0c70: state = stepBiosKeyInterruptTimer(memory, state); break;
      case 0x0c73:
        if (!ports) return { state, boundary: 'psg-bus' };
        state = executeBiosPlayInterrupt(memory, state, ports); break;
      case 0x0d02: return { state: returnBiosKeyInterrupt(memory, state), boundary: 'returned' };
      case 0xfd9a: return { state, boundary: 'H.KEYI' };
      case 0xfd9f: return { state, boundary: 'H.TIMI' };
      case 0x0ef1: return { state, boundary: 'event-handler' };
      case 0x0c90:
        if (!scanCounter) return { state, boundary: 'keyboard-handler' };
        state = stepBiosKeyInterruptScanCounter(memory, state); break;
      case 0x0c99: case 0x0c9c: case 0x0ca4: case 0x0cae:
        if (!triggerInputs) return { state, boundary: 'joystick-handler' };
        state = stepBiosKeyInterruptTriggers(memory, state); break;
      case 0x120c: return { state, boundary: 'joystick-read' };
      case 0x1226: return { state, boundary: 'keyboard-row-read' };
      case 0x0cba: case 0x0cc1: case 0x0cc9: case 0x0cd1: case 0x0cd9: case 0x0ce1:
        if (!triggerEvents) return { state, boundary: 'trigger-events' };
        state = stepBiosKeyInterruptTriggerEvents(memory, state); break;
      case 0x0d12:
        if (!keyboardPorts) return { state, boundary: 'keyboard-scan' };
        state = scanBiosKeyboardMatrix(memory, state, keyboardPorts); break;
      case 0x0d33: return { state, boundary: 'hot-break' };
      case 0x0d3a: return { state, boundary: 'keyboard-change-detection' };
      default: throw new Error(`Unsupported BIOS IRQ continuation $${state.pc.toString(16)}`);
    }
  }
  throw new Error('BIOS IRQ step limit exceeded');
}
