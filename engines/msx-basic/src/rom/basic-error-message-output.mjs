import { stepBasicErrorPrint } from './basic-error-print.mjs';
import { beginBasicMessageOutput } from './basic-message-output.mjs';

// BASIC error output $4113 → $6678. Stops at OUTDO, $4116 for an empty
// message, or $406F on descriptor overflow. BIOS output remains external.
export function beginBasicErrorMessageOutput(memory, registers, options = {}) {
  const state=stepBasicErrorPrint(memory,{...registers,pc:0x4113});
  if(state.pc!==0x6678)throw new Error('Unexpected error-message call');
  return beginBasicMessageOutput(memory,state,options);
}
