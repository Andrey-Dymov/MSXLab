import {ERROR_CODES} from './tables.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

export function tryMsxDsko(state,services) {
  if(!services?.IS_MSX || state.A!==68)return false;
  const {MEM,B}=state, at=n=>MEM[(B.TXTPTR+n)&65535];
  if(at(1)!==83||at(2)!==75||at(3)!==79||at(4)!==36)return false;
  for(let i=0;i<5;i++)services.CHRGET();
  let drive;
  const runner=createMsxStatementRunner([
    createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept:value=>{drive=value;}}),
    ()=>{if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();},
    createMsxArgumentStep(state,services,{kind:'number',accept:sector=>{
      services.expr_require_end();
      if(!Number.isFinite(drive)||Math.trunc(drive)<0||Math.trunc(drive)>8){state.msxNextErrorNumber=62;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      if(!Number.isFinite(sector)||sector< -32768||sector>65535)services.FCERR();
      state.msxSectorReader.write(Math.trunc(drive),Math.trunc(sector)&65535);
    }}),
  ]);
  if(!runner.resume())services.msxSuspendStatement(runner);
  return true;
}
