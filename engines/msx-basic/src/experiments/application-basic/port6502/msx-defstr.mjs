import {TOKENS} from './tables.mjs';

// DEFSTR changes the default type for names beginning with selected letters.
export function tryMsxDefstr(state, services) {
  if(!services?.IS_MSX || state.A!==TOKENS.DEFK) return false;
  let p=(state.B.TXTPTR+1)&65535;
  while(state.MEM[p]===32||state.MEM[p]===9)p=(p+1)&65535;
  if(state.MEM[p]!==83||state.MEM[(p+1)&65535]!==84||state.MEM[(p+2)&65535]!==82)return false;
  for(let i=0;i<4;i++) services.CHRGET();
  for (;;) {
    let start=services.CHRGOT();if(start<65||start>90)services.SNERR();
    services.CHRGET();let end=start;
    if(services.CHRGOT()===TOKENS.MINUTK) {
      services.CHRGET();end=services.CHRGOT();if(end<start||end>90)services.SNERR();services.CHRGET();
    }
    for(let i=start;i<=end;i++) {state.msxDefaultString[i-65]=1;state.msxDefaultInteger[i-65]=0;}
    if(services.CHRGOT()!==44){services.expr_require_end();return true;}
    services.CHRGET();
  }
}
