import { setupBasicStringOutput } from './setup-basic-string-output.mjs';
import { stepBasicStringOutput } from './basic-string-output.mjs';
// $4A89–$4A8B: start output of the formatted string via BIOS OUTDO.
export function beginBasicPrintTextOutput(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4a89)throw new RangeError('Unsupported PRINT text-output entry');
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x4a);s.sp=(s.sp-1)&65535;memory.write(s.sp,0x8c);
  s.pc=0x667b;Object.assign(s,setupBasicStringOutput(memory,s,options));return stepBasicStringOutput(memory,s);
}
