import {TOKENS} from './tables.mjs';

// Select the current numeric default. Arithmetic remains JS Number and does
// not yet implement the precision or rounding of MSX decimal double values.
export function tryMsxDefdbl(state, services) {
  if(!services?.IS_MSX || state.A!==TOKENS.DEFK)return false;
  let p=(state.B.TXTPTR+1)&65535;
  while(state.MEM[p]===32||state.MEM[p]===9)p=(p+1)&65535;
  if(state.MEM[p]!==68||state.MEM[(p+1)&65535]!==66||state.MEM[(p+2)&65535]!==76)return false;
  for(let i=0;i<4;i++)services.CHRGET();
  for (;;) {
    let start=services.CHRGOT();if(start<65||start>90)services.SNERR();
    services.CHRGET();let end=start;
    if(services.CHRGOT()===TOKENS.MINUTK) {
      services.CHRGET();end=services.CHRGOT();if(end<start||end>90)services.SNERR();services.CHRGET();
    }
    for(let i=start;i<=end;i++) {state.msxDefaultString[i-65]=0;state.msxDefaultInteger[i-65]=0;}
    if(services.CHRGOT()!==44){services.expr_require_end();return true;}
    services.CHRGET();
  }
}
