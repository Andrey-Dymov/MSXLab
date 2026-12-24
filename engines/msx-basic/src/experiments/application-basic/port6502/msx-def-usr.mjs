import {TOKENS,ERROR_CODES} from './tables.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

// Registration only: this application interpreter does not execute Z80 code.
export function tryMsxDefUsr(state, services) {
  if (!services?.IS_MSX || state.A!==TOKENS.DEFK) return false;
  let p=(state.B.TXTPTR+1)&65535;
  while(state.MEM[p]===32 || state.MEM[p]===9) p=(p+1)&65535;
  if(state.MEM[p]!==TOKENS.USRK) return false;
  services.CHRGET();services.CHRGET();
  let index=0, c=services.CHRGOT();
  if(c>=48 && c<=57) {index=c-48;services.CHRGET();}
  if(services.CHRGOT()!==TOKENS.EQULTK) services.SNERR();
  services.CHRGET();
  const runner=createMsxStatementRunner([
    createMsxArgumentStep(state,services,{kind:'number',accept:value=>{
      services.expr_require_end();
      if(!Number.isFinite(value)||value < -32768||value > 32767){state.X=ERROR_CODES.ERROV;services.ERROR();}
      (state.msxUsrAddresses??=new Map()).set(index,Math.trunc(value)&65535);
    }}),
  ]);
  if(!runner.resume())services.msxSuspendStatement(runner);
  return true;
}
