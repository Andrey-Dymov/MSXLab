import { enterBasicDirectStatement } from './basic-direct-statement-entry.mjs';
import { dispatchBasicStatement } from './basic-statement-dispatch.mjs';
// Resume direct input after BIOS ISFLIO and stop at the selected statement path.
export function dispatchBasicDirectInput(memory, registers, options = {}) {
  let s=enterBasicDirectStatement(memory,registers);
  if(s.pc!==0x4640)return s;
  s=dispatchBasicStatement(memory,s,options);
  if(s.pc===0xff43){
    if(options.onStatementDispatchHook)options.onStatementDispatchHook(memory,s);else if(memory.read(0xff43)!==0xc9)return s;
    s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
    if(s.pc!==0x4649)throw new Error('H_GONE changed return address');
    s=dispatchBasicStatement(memory,s,options);
  }
  return s;
}
