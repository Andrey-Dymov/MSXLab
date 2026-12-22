import { analyzeBasicString } from './analyze-basic-string.mjs';
import { pushStringDescriptor } from './push-string-descriptor.mjs';

// BASIC $6678–$667A: call string analysis; stop at $667B or error $406F.
export function prepareBasicMessage(memory, registers, options = {}) {
  const s={...registers};
  if(!Number.isInteger(s.sp)||s.sp<0||s.sp>0xffff)throw new RangeError('sp out of range');
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x66);
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x7b);
  s.pc=0x6635;
  Object.assign(s,analyzeBasicString(memory,s,options));
  return pushStringDescriptor(memory,s);
}
