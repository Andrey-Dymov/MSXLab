import { writeBasicTokenByte } from './basic-token-buffer-write.mjs';
import { processBasicTokenizerLineNumber } from './basic-tokenizer-line-number.mjs';
import { parseBasicRadixNumber } from './basic-radix-number.mjs';
// $44D2–$44DD: emit the radix token, parse its value and append the word.
export function tokenizeBasicRadixNumber(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x44d2)throw new RangeError('Unsupported radix token entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  push(0x44d5);Object.assign(s,writeBasicTokenByte(memory,s));if(s.pc!==0x44d5)return s;
  push(s.de);push(s.bc);push(0x44da);s.pc=0x4eb8;Object.assign(s,parseBasicRadixNumber(memory,s,options));if(s.pc!==0x44da)return s;
  s.bc=pop();s.pc=0x4449;return processBasicTokenizerLineNumber(memory,s,options);
}
