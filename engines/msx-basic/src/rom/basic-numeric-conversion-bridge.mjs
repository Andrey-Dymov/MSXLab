import { getValueType } from './value-type.mjs';
// BASIC $2EB1–$2EBD, $2EC1–$2ED5, $303A–$3041.
export function bridgeBasicNumericConversion(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x303a){push(0x303b);Object.assign(s,getValueType(memory));if(pop()!==0x303b)throw new Error('GETYPR changed return address');if(!(s.f&1)){s.pc=pop();return s;}if(s.f&0x40){s.pc=0x406d;return s;}if(s.f&0x80){push(0x3042);s.pc=0x2fc8;return s;}s.pc=0x3042;return s;}
  if(s.pc===0x2ebe){push(0x2ec1);s.pc=0x2edf;return s;}
  if(s.pc===0x2eb1){[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf7f8);{const v=word(s.sp);setWord(s.sp,s.hl);s.hl=v;}push(s.hl);s.hl=word(0xf7f6);{const v=word(s.sp);setWord(s.sp,s.hl);s.hl=v;}push(s.hl);[s.de,s.hl]=[s.hl,s.de];s.pc=pop();return s;}
  if(s.pc===0x2ec1){[s.de,s.hl]=[s.hl,s.de];setWord(0xf7f8,s.hl);s.hl=s.bc;setWord(0xf7f6,s.hl);[s.de,s.hl]=[s.hl,s.de];s.pc=pop();return s;}
  if(s.pc===0x2ecc){s.hl=word(0xf7f8);[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf7f6);s.bc=s.hl;s.pc=pop();return s;}
  throw new RangeError('Unsupported numeric conversion bridge entry');
}
