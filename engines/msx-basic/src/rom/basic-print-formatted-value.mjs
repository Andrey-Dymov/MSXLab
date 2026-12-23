import { analyzeBasicString } from './analyze-basic-string.mjs';
import { pushStringDescriptor } from './push-string-descriptor.mjs';
// $4A55–$4A63: create a string for numeric text and invoke H_PRTF/ISFLIO.
export function prepareBasicFormattedPrint(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x4a55){push(0x4a58);s.pc=0x6635;Object.assign(s,analyzeBasicString(memory,s,options));if(s.pc!==0x6654)return s;Object.assign(s,pushStringDescriptor(memory,s));if(s.pc!==0x4a58)return s;
    write(s.hl,0x20);s.hl=word(0xf7f8);const old=read(s.hl),v=(old+1)&255;write(s.hl,v);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);push(0x4a61);s.pc=0xff52;return s;}
  if(s.pc===0x4a61){push(0x4a64);s.pc=0x014a;return s;}
  throw new RangeError('Unsupported formatted PRINT entry');
}
