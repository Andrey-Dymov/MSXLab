// Standalone positive-period frame counter. Not yet connected to BASIC syntax
// or the browser clock; zero, reconfiguration, and OFF phase semantics require
// comparison with an MSX ROM before claiming full INTERVAL compatibility.
export function createMsxInterval(events) {
  if (!events || typeof events.signal !== 'function' || typeof events.setMode !== 'function') throw new TypeError('An event controller is required');
  let period=1, elapsed=0, mode='off';
  return {
    configure(frames) {
      if (!Number.isInteger(frames) || frames < 1 || frames > 65535) throw new RangeError('Expected a positive 16-bit frame count');
      period=frames; elapsed=0;
    },
    setMode(value) {
      if (!['on','off','stop'].includes(value)) throw new RangeError('Invalid INTERVAL mode');
      mode=value; events.setMode('interval',0,value);
    },
    advance(frames=1) {
      if (!Number.isSafeInteger(frames) || frames < 0) throw new RangeError('Invalid frame count');
      if(mode==='off') return;
      const total=elapsed+frames;
      if(total>=period) events.signal('interval',0);
      elapsed=total%period;
    },
    reset() {period=1;elapsed=0;mode='off';events.setMode('interval',0,'off');},
  };
}
