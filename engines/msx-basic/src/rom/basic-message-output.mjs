import { prepareBasicMessage } from './prepare-basic-message.mjs';
import { setupBasicStringOutput } from './setup-basic-string-output.mjs';
import { stepBasicStringOutput } from './basic-string-output.mjs';

// BASIC $6678–$668D: prepare a message and begin output. Stops before OUTDO,
// on normal return for an empty string, or at BASIC's complexity error.
export function beginBasicMessageOutput(memory, registers, options = {}) {
  let state=prepareBasicMessage(memory,registers,options);
  if(state.pc!==0x667b)return state;
  state=setupBasicStringOutput(memory,state,options);
  return stepBasicStringOutput(memory,state);
}
