import { writeBasicTokenByte } from './basic-token-buffer-write.mjs';
// BASIC $4406–$441C: apostrophe expands to colon, REM and its token.
export function processBasicApostropheToken(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const d=s.a-0xe6;s.f=(d&0x80)|(0xe6&0x28)|(d===0?0x40:0)|((s.a^0xe6^d)&0x10)|(((s.a^0xe6)&(s.a^d)&0x80)?4:0)|2|(d<0?1:0);
  if(s.a!==0xe6){s.pc=0x44b4;return s;}
  push((s.a<<8)|s.f);s.a=0x3a;push(0x440f);Object.assign(s,writeBasicTokenByte(memory,s));if(s.pc!==0x440f)return s;
  s.a=0x8f;push(0x4414);Object.assign(s,writeBasicTokenByte(memory,s));if(s.pc!==0x4414)return s;
  const af=pop();s.a=af>>>8;s.f=af&255;push(s.hl);const saved=word(s.sp);write(s.sp,0);write(s.sp+1,0);s.hl=saved;s.pc=0x4318;return s;
}
