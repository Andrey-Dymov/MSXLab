import {TOKENS} from './tables.mjs';

// With the current tokenizer TRON/TROFF are T,R followed by ON/OFF tokens.
export function tryMsxTraceStatement(state, services) {
  if (!services?.IS_MSX || state.A!==84) return false;
  const p=state.B.TXTPTR, next=state.MEM[(p+1)&65535], mode=state.MEM[(p+2)&65535];
  if (next!==82 || (mode!==TOKENS.ONK && mode!==0xe8)) return false;
  services.CHRGET();services.CHRGET();services.CHRGET();
  services.expr_require_end();
  state.msxTrace=mode===TOKENS.ONK;
  return true;
}

export function emitMsxTraceLine(state, services) {
  if (services?.IS_MSX && state.msxTrace) services.outs(`[${state.B.CURLIN}]`);
}
