// Drive an existing WebMSX audio socket from host-provided virtual base CPU
// cycles while its own CPU/video scheduler is paused. WebMSX calls its audio
// socket once per nominal 32 base cycles; this adapter does not generate VDP
// interrupts, finish video frames, schedule wall time, or resume the machine.
export function createWebMsxAudioClock(machine) {
  const socket = machine?.getAudioSocket?.();
  if (typeof socket?.audioClockPulse32 !== 'function') {
    throw new TypeError('Expected an initialized WebMSX audio socket');
  }
  let remainder = 0;
  return {
    advanceBaseCycles(cycles) {
      if (!Number.isSafeInteger(cycles) || cycles < 0 || cycles > Number.MAX_SAFE_INTEGER - remainder) {
        throw new RangeError('Expected a non-negative safe number of base cycles');
      }
      const total = remainder + cycles;
      const pulses = Math.floor(total / 32);
      remainder = total % 32;
      for (let i = 0; i < pulses; i++) socket.audioClockPulse32();
      return pulses;
    },
    get pendingBaseCycles() { return remainder; },
  };
}
