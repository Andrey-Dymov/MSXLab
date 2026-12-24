import {TOKENS} from './tables.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

// Cassette data is supplied by a host adapter as already-decoded tokenized
// BASIC bytes; no audio or tape signalling is performed by this interpreter.
export function tryMsxCload(state, services) {
  if(!services?.IS_MSX || state.A!==67)return false;
  if(state.MEM[(state.B.TXTPTR+1)&65535]!==TOKENS.LOADTK)return false;
  services.CHRGET();services.CHRGET();
  if(services.CHRGOT()===TOKENS.PRINTK)throw new Error('CLOAD?: проверка кассеты пока не поддерживается');
  let name=null;
  const runner=createMsxStatementRunner([
    ()=>{
      if(services.CHRGOT()===0||services.CHRGOT()===58)return;
      if(!services.expr_next_is_string())services.SNERR();
      return createMsxArgumentStep(state,services,{kind:'string',accept:bytes=>{if(bytes.length>6)services.FCERR();name=String.fromCharCode(...bytes);}})();
    },
    ()=>{services.expr_require_end();services.msxCload(name);},
  ]);
  if(!runner.resume())services.msxSuspendStatement(runner);return true;
}
