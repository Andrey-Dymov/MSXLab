import { moveBasicMemoryBackward } from './basic-memory-move-backward.mjs';
import { insertBasicProgramLine } from './basic-program-line-insert.mjs';
import { beginBasicProgramLineEdit } from './basic-program-line-edit.mjs';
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

// Continue through line editing while pointers need no conversion.
export function prepareAndBeginBasicProgramLineEdit(memory, registers, options = {}) {
  const decision=prepareFindAndDecideBasicProgramLine(memory,registers,options);
  return decision.pc===0x54ea?beginBasicProgramLineEdit(memory,decision,options):decision;
}

// Complete the prepared insertion when the memory check succeeds.
export function prepareAndWriteBasicProgramLine(memory, registers, options = {}) {
  let s=prepareAndBeginBasicProgramLineEdit(memory,registers,options);
  if(s.pc===0x6250)s=moveBasicMemoryBackward(memory,s,options);
  if(s.pc===0x4218)s=insertBasicProgramLine(memory,s,options);
  return s;
}
