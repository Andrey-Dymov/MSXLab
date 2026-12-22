import { freeBasicString } from './free-basic-string.mjs';
import { readStringDescriptor } from './read-string-descriptor.mjs';
// BASIC $667B–$6680: free temporary string and read its descriptor.
// Stops at $6681 before the output loop; H_FRET remains a machine hook.
export function setupBasicStringOutput(memory, registers, options={}) {
  const s={...registers};
  if(!Number.isInteger(s.sp)||s.sp<0||s.sp>0xffff)throw new RangeError('sp out of range');
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  push(0x667e);s.pc=0x67d3;Object.assign(s,freeBasicString(memory,s,options));
  if(s.pc!==0x667e)throw new Error('Free string changed return address');
  push(0x6681);Object.assign(s,readStringDescriptor(memory,s));
  if(s.pc!==0x6681)throw new Error('Descriptor read changed return address');
  return s;
}
