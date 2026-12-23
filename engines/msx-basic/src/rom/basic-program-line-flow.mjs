import { decideBasicProgramLine } from './basic-program-line-decision.mjs';
import { prepareBasicProgramLine } from './basic-program-line-prepare.mjs';
import { findBasicProgramLine } from './basic-program-line-search.mjs';
// Connect numbered-line preparation with its original BASIC program search.
export function prepareAndFindBasicProgramLine(memory, registers, options = {}) {
  const prepared=prepareBasicProgramLine(memory,registers,options);
  if(prepared.pc!==0x4295)return prepared;
  return findBasicProgramLine(memory,prepared,options);
}

// Continue through the decision; actual program mutation remains a separate stage.
export function prepareFindAndDecideBasicProgramLine(memory, registers, options = {}) {
  const found=prepareAndFindBasicProgramLine(memory,registers,options);
  return found.pc===0x41de?decideBasicProgramLine(memory,found):found;
}
