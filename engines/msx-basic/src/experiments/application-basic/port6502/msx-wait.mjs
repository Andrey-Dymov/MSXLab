// WAIT polls a host port without an unbounded synchronous loop. Each poll
// consumes a BASIC execution step; runSlice can yield between batches.
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';
export function beginMsxWait(state, services) {
  const byte=value=>{if(!Number.isFinite(value)||value<0||value>255)services.FCERR();return Math.trunc(value);};
  let phase=0,port,mask,xor=0;
  function accept(value) {
    if(phase===0){port=byte(value);if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();phase=1;return;}
    if(phase===1){mask=byte(value);if(services.CHRGOT()===44){services.CHRGET();phase=2;return;}}
    else xor=byte(value);
    services.expr_require_end();phase=3;
    if(((state.msxPorts.read(port)^xor)&mask)===0)state.msxWaitPending={port,mask,xor};
  }
  const runner=createMsxStatementRunner(()=>phase===3?null:
    createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept}));
  if(!runner.resume())services.msxSuspendStatement(runner);
}

export function pollMsxWait(state) {
  const pending=state.msxWaitPending;
  if(!pending)return false;
  if(((state.msxPorts.read(pending.port)^pending.xor)&pending.mask)===0)return true;
  state.msxWaitPending=null;return false;
}
