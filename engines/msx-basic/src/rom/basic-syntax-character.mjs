import { getBasicCharacter } from './get-basic-character.mjs';
// BASIC $558C–$5596 (SYNCHR): compare the source character with the inline
// parameter, update the return address and advance CHRGTR on a match.
export function checkBasicSyntaxCharacter(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x0008&&s.pc!==0x558c)throw new RangeError('Unsupported syntax-check entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  s.a=read(s.hl);const parameter=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=parameter;
  const b=read(s.hl),d=s.a-b;s.f=(d&0x80)|(b&0x28)|(d===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^d)&0x80)?4:0)|2|(d<0?1:0);
  s.hl=(s.hl+1)&65535;const original=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=original;
  if(!(s.f&0x40)){s.pc=0x4055;return s;}
  return getBasicCharacter(memory,s,{...options,advance:true});
}
