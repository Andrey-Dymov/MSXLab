// Run one output slice while its destination is selected, releasing it while
// the statement waits. The caller owns statement cancellation and errors.
export function createMsxOutputLease(state, services, {kind, channel, initialFailure, changedFailure} = {}) {
  if(kind==='printer') {
    const run=fn=>{services.io_begin_printer();try{return fn();}finally{services.io_end_printer();}};
    return {allowKeyboardInput:true,runInitial:run,resume:run};
  }
  if(kind!=='channel' || typeof initialFailure!=='function' || typeof changedFailure!=='function')
    throw new TypeError('Invalid BASIC output lease');
  let lease=null,outputColumn,expectedPosition,started=false;
  return {
    get allowKeyboardInput(){return !!lease;},
    runInitial(fn) {
      if(started)throw new Error('BASIC output lease already started');
      started=true;const consoleColumn=state.B.TRMPOS;
      if(!services.io_select_output(channel))return initialFailure();
      lease=state.services?.IS_MSX?services.io_capture_suspended_output(channel):null;
      let waiting=false;
      try {waiting=fn(!!lease)===false;return !waiting;}
      finally {
        const column=state.B.TRMPOS;services.io_release_channel();
        if(waiting){outputColumn=column;if(!lease.sharedText)state.B.TRMPOS=consoleColumn;expectedPosition=lease.position();}
      }
    },
    resume(fn) {
      if(!lease?.isCurrent() || lease.position()!==expectedPosition)return changedFailure();
      const previousColumn=state.B.TRMPOS;
      if(!services.io_select_output(channel))return changedFailure();
      state.B.TRMPOS=outputColumn;
      try{return fn();}
      finally {outputColumn=state.B.TRMPOS;services.io_release_channel();if(!lease.sharedText)state.B.TRMPOS=previousColumn;expectedPosition=lease.position();}
    },
  };
}
