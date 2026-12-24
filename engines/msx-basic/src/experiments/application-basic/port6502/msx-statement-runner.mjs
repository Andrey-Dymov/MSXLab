// Sequential operator frames. A step returns either nothing (completed action)
// or {resume, cancel, accept}; resume yields {done, value}, accept consumes it.
// Each step is started once and the next step starts only after it completes.
// steps may also be nextStep(index), returning a step function or null to end.
export function createMsxStatementRunner(steps, {finally: cleanup = () => {}} = {}) {
  const isArray=Array.isArray(steps);
  if ((!isArray && typeof steps !== 'function') || (isArray && steps.some(step => typeof step !== 'function')) || typeof cleanup !== 'function')
    throw new TypeError('Invalid BASIC statement frames');
  const nextStep=isArray ? index => index < steps.length ? steps[index] : null : steps;
  let index = 0, active = null, closed = false;
  const finish = () => { if (!closed) { closed = true; cleanup(); } };
  return {
    resume() {
      if (closed) throw new Error('BASIC statement runner is closed');
      try {
        for (;;) {
          if (active) {
            const result = active.resume();
            if (!result || typeof result.done !== 'boolean') throw new TypeError('Invalid BASIC frame result');
            if (!result.done) return false;
            const completed = active; active = null;
            if (completed.accept) completed.accept(result.value);
            index++;
          }
          const step=nextStep(index);
          if(step==null) { finish(); return true; }
          if(typeof step!=='function') throw new TypeError('Invalid BASIC statement step');
          const frame = step();
          if (frame == null) { index++; continue; }
          if (typeof frame.resume !== 'function' || typeof frame.cancel !== 'function' ||
              (frame.accept != null && typeof frame.accept !== 'function'))
            throw new TypeError('Invalid BASIC statement frame');
          active = frame;
        }
      } catch (error) {
        try { active?.cancel(); } finally { finish(); }
        throw error;
      }
    },
    cancel() {
      if (closed) return;
      try { active?.cancel(); } finally { active = null; finish(); }
    },
  };
}

// Build one argument step for an operator compiler. The caller controls the
// syntax, separator options and when the resulting value is committed.
export function createMsxArgumentStep(state, services, {kind, options = {}, accept, validateSync}) {
  if ((kind !== 'number' && kind !== 'string') || typeof accept !== 'function' || (validateSync!=null && typeof validateSync!=='function'))
    throw new TypeError('Invalid BASIC argument step');
  return () => {
    const numeric = kind === 'number';
    const pending = numeric
      ? services.expr_try_numeric_keyboard_input(options)
      : services.expr_try_keyboard_input_assignment(options);
    if (!pending) {
      validateSync?.();
      accept(numeric ? services.FRMEVL_C() : services.expr_string_value());
      return;
    }
    let pointer = state.B.TXTPTR;
    return {
      resume() {
        state.B.TXTPTR = pointer;
        try {
          if (numeric) return pending.resume();
          if (!pending.input.poll()) return {done: false};
          const value = services.expr_finish_keyboard_input_assignment(pending, options);
          return value === null ? {done: false} : {done: true, value};
        } finally { pointer = state.B.TXTPTR; }
      },
      cancel() { if (numeric) pending.cancel(); else pending.input.cancel(); },
      accept,
    };
  };
}

export function createMsxLvalueStep(state,services,accept,{parseFallback}={}) {
  if(typeof accept!=='function'||(parseFallback!=null&&typeof parseFallback!=='function'))throw new TypeError('Invalid BASIC lvalue step');
  return ()=>{
    const pending=services.expr_try_keyboard_lvalue();
    if(!pending){accept(parseFallback?parseFallback():services.expr_parse_any_lvalue());return;}
    let pointer=state.B.TXTPTR;
    return {resume(){state.B.TXTPTR=pointer;try{return pending.resume();}finally{pointer=state.B.TXTPTR;}},cancel(){pending.cancel();},accept};
  };
}

