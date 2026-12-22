import { resetBasicStack } from './reset-basic-stack.mjs';
// BASIC $409B–$40A3: prepare warm start and reuse the stack-reset routine.
export function warmRestartBasic(memory, registers, options = {}) {
  const s={...registers};
  if(s.pc!==0x409b && s.pc!==0x409e)throw new RangeError('Unsupported warm restart entry');
  if(s.pc===0x409b)s.bc=0x411e;
  s.hl=memory.read(0xf6b1)|(memory.read(0xf6b2)<<8);s.pc=0x62f0;
  return resetBasicStack(memory,s,options);
}
