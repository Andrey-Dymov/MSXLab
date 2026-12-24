// WAIT polls a host port without an unbounded synchronous loop. Each poll
// consumes a BASIC execution step; runSlice can yield between batches.
export function beginMsxWait(state, services) {
  const byte=value=>{if(!Number.isFinite(value)||value<0||value>255)services.FCERR();return Math.trunc(value);};
  const port=byte(services.FRMEVL_C());if(services.CHRGOT()!==44)services.SNERR();
  services.CHRGET();const mask=byte(services.FRMEVL_C());let xor=0;
  if(services.CHRGOT()===44){services.CHRGET();xor=byte(services.FRMEVL_C());}
  services.expr_require_end();
  const pending={port,mask,xor};
  if(((state.msxPorts.read(port)^xor)&mask)===0)state.msxWaitPending=pending;
}

export function pollMsxWait(state) {
  const pending=state.msxWaitPending;
  if(!pending)return false;
  if(((state.msxPorts.read(pending.port)^pending.xor)&pending.mask)===0)return true;
  state.msxWaitPending=null;return false;
}
