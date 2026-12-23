import { enterBasicDirectStatement } from './basic-direct-statement-entry.mjs';
import { stepBasicMainLoopLine } from './basic-main-loop-line.mjs';
import { prepareAndFinishBasicProgramLine } from './basic-program-line-flow.mjs';
// Connect line input/tokenization to numbered-line editing, stopping at direct
// execution, the main loop, or an external/untranslated boundary.
export function processBasicInputLine(memory, registers, options = {}) {
  let s=stepBasicMainLoopLine(memory,registers,options);
  if(s.pc===0xff11){
    if(options.onDirectDecisionHook)options.onDirectDecisionHook(memory,s);else if(memory.read(0xff11)!==0xc9)return s;
    s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
    if(s.pc!==0x41ab)throw new Error('H_DIRD changed return address');
    s=stepBasicMainLoopLine(memory,s,options);
  }
  return s.pc===0x41b4?prepareAndFinishBasicProgramLine(memory,s,options):s;
}

// Begin direct execution up to the machine-owned BIOS ISFLIO call.
export function processBasicInputLineToDirectBios(memory, registers, options = {}) {
  const s=processBasicInputLine(memory,registers,options);
  return s.pc===0x6d48?enterBasicDirectStatement(memory,s):s;
}
