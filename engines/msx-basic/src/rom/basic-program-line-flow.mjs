import { resetBasicStack } from './reset-basic-stack.mjs';
import { initializeBasicRandom } from './basic-random-initialize.mjs';
import { initializeBasicMemory } from './basic-initialize-memory.mjs';
import { closeAllBasicChannelsStep } from './basic-close-all-channels.mjs';
import { closeBasicChannel } from './close-basic-channel.mjs';
import { prepareBasicInitializationStack } from './basic-initialize-stack-entry.mjs';
import { finalizeBasicProgramLine } from './basic-program-line-finalize.mjs';
import { startBasicInitialization } from './basic-initialize-start.mjs';
import { initializeBasicDefaultTypes } from './basic-default-variable-types.mjs';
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

// Continue a line edit through default hooks up to random-state initialization.
export function prepareAndInitializeBasicProgramLine(memory, registers, options = {}) {
  let s=prepareAndWriteBasicProgramLine(memory,registers,options);
  const hooks=new Map([[0xff16,options.onLineEditStartHook],[0xff1b,options.onLineEditEndHook],[0xfecb,options.onRunClearHook],[0xfed0,options.onClearHook],[0xfed5,options.onDefaultTypesHook]]);
  for(let i=0;i<32;i++){
    if(hooks.has(s.pc)){const callback=hooks.get(s.pc);if(callback)callback(memory,s);else if(memory.read(s.pc)!==0xc9)return s;s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;continue;}
    if([0x4237,0x423a,0x4247,0x424a].includes(s.pc))s=finalizeBasicProgramLine(memory,s,options);
    else if([0x629a,0x629d,0x62a1,0x62a4,0x62a7].includes(s.pc))s=startBasicInitialization(memory,s);
    else if([0x62aa,0x62b2].includes(s.pc))s=initializeBasicDefaultTypes(memory,s);
    else return s;
  }
  throw new Error('BASIC line initialization exceeded stage limit');
}

// Continue through random/memory initialization and available channel closures.
export function prepareAndResetBasicProgramLine(memory, registers, options = {}) {
  let s=prepareAndInitializeBasicProgramLine(memory,registers,options);
  for(let i=0;i<1024;i++){
    if(s.pc===0x2c24)s=initializeBasicRandom(memory,s);
    else if(s.pc===0x62ba)s=initializeBasicMemory(memory,s);
    else if([0x6c1c,0x6bf3].includes(s.pc))s=closeAllBasicChannelsStep(memory,s);
    else if(s.pc===0x6b24)s=closeBasicChannel(memory,s);
    else if([0x62db,0x62e5].includes(s.pc))s=prepareBasicInitializationStack(memory,s);
    else return s;
  }
  throw new Error('BASIC initialization exceeded stage limit');
}

// Resume the initialized interpreter up to the main loop or an external boundary.
export function prepareAndFinishBasicProgramLine(memory, registers, options = {}) {
  let s=prepareAndResetBasicProgramLine(memory,registers,options);
  for(let i=0;i<8;i++){
    if(s.pc===0x62f0){
      if(!options.onStackHook && memory.read(0xfeda)!==0xc9)return s;
      if(!options.onFinishInputHook && memory.read(0xff5c)!==0xc9)return s;
      s=resetBasicStack(memory,s,options);
    } else if(s.pc===0x4247||s.pc===0x424a)s=finalizeBasicProgramLine(memory,s,options);
    else if(s.pc===0xff1b){
      if(options.onLineEditEndHook)options.onLineEditEndHook(memory,s);else if(memory.read(s.pc)!==0xc9)return s;
      s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
    } else return s;
  }
  throw new Error('BASIC line finalization exceeded stage limit');
}
