// High-level event controller; the host supplies trigger and collision events.
// This does not emulate VDP collision detection or joystick hardware.
export function createMsxEvents() {
  const events = new Map();
  const key = (kind, index) => `${kind}:${index}`;
  function entry(kind, index = 0) {
    const id = key(kind, index);
    if (!events.has(id)) events.set(id, {kind, index, line: 0, mode: 'off', pending: false, active: false, frameSP: null});
    return events.get(id);
  }
  function register(kind, index, line) { entry(kind, index).line = line; }
  function setMode(kind, index, mode) {
    const event = entry(kind, index); event.mode = mode;
    if (mode === 'off') event.pending = false;
  }
  function signal(kind, index = 0) {
    const event = entry(kind, index);
    if (event.mode !== 'off') event.pending = true;
  }
  function watching(kind,index=0) { return entry(kind,index).mode !== 'off'; }
  function next(kind) { return [...events.values()].find(e => (!kind || e.kind===kind) && e.pending && e.mode === 'on' && e.line && !e.active); }
  function returned(sp) {
    const event = [...events.values()].find(e => e.active && e.frameSP === ((sp - 1) & 255));
    if (event) { event.active = false; event.frameSP = null; }
    return event;
  }
  function cancelActive(kind,index) {
    for(const event of events.values())if(event.kind===kind && (index===undefined||event.index===index) && event.active){event.active=false;event.frameSP=null;}
  }
  function reset() { events.clear(); }
  function hasRegisteredTargets() { return [...events.values()].some(event=>event.line!==0); }
  return {register, setMode, signal, watching, next, returned, cancelActive, reset, hasRegisteredTargets};
}
