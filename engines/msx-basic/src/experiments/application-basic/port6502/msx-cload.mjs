import {TOKENS} from './tables.mjs';

// Cassette data is supplied by a host adapter as already-decoded tokenized
// BASIC bytes; no audio or tape signalling is performed by this interpreter.
export function tryMsxCload(state, services) {
  if(!services?.IS_MSX || state.A!==67)return false;
  if(state.MEM[(state.B.TXTPTR+1)&65535]!==TOKENS.LOADTK)return false;
  services.CHRGET();services.CHRGET();
  if(services.CHRGOT()===TOKENS.PRINTK)throw new Error('CLOAD?: проверка кассеты пока не поддерживается');
  let name=null;
  if(services.CHRGOT()!==0 && services.CHRGOT()!==58) {
    if(!services.expr_next_is_string())services.SNERR();
    const bytes=services.expr_string_value();if(bytes.length>6)services.FCERR();
    name=String.fromCharCode(...bytes);
  }
  services.expr_require_end();services.msxCload(name);return true;
}
