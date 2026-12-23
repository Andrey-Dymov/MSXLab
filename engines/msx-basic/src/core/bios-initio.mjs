import { executeInitioPrefix } from './bios-initio-prefix.mjs';
import { clearInitioMusicState } from './bios-initio-music-clear.mjs';
import { executeInitioQueueStart } from './bios-initio-queue-start.mjs';
import { executeInitioQueueFinish } from './bios-initio-queue-finish.mjs';
import { executeBiosRestoreRegisters } from './bios-restore-registers.mjs';

// MSX1 PAL INITIO: functional execution through the BIOS return. Port bus
// behavior, external joystick/cassette input, printer and interrupt timing
// remain caller-owned; the caller must supply a correctly mapped memory.
export function executeBiosInitio(memory, registers, ports) {
  let s = executeInitioPrefix(memory, registers, ports);
  s = clearInitioMusicState(memory, s);
  for (let i = 0; i < 3; i++) {
    if (s.pc !== 0x04d3) throw new Error('Unexpected INITIO queue entry');
    s = executeInitioQueueStart(memory, s, ports);
    s = executeInitioQueueFinish(memory, s, ports);
  }
  if (s.pc !== 0x08da) throw new Error('INITIO did not reach return tail');
  return executeBiosRestoreRegisters(memory, s);
}
