import { stepBasicTokenizerBoundary } from './basic-tokenizer-boundaries.mjs';
import { classifyBasicTokenCharacter } from './basic-tokenizer-classify.mjs';
// BASIC $42B2–$42E8 through the first token branch. H_CRUN is machine-owned.
export function startBasicTokenizer(memory, registers, { onTokenizerHook } = {}) {
  let s=stepBasicTokenizerBoundary(memory,{...registers,pc:0x42b2});
  if(onTokenizerHook)onTokenizerHook(memory,s);else if(memory.read(0xff20)!==0xc9)throw new Error('H_CRUN requires a machine hook');
  s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
  if(s.pc!==0x42bc)throw new Error('H_CRUN changed its return address');
  s=stepBasicTokenizerBoundary(memory,s);
  return s.pc===0x42d9?classifyBasicTokenCharacter(memory,s):s;
}
