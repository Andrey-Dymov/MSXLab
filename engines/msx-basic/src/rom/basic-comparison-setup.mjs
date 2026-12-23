import { getValueType } from './value-type.mjs';
// BASIC $4D08–$4D21: prepare numeric or string comparison.
export function prepareBasicComparison(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4d08)throw new RangeError('Unsupported comparison setup entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  s.a=s.bc>>>8;{const b=0x64,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);}if(!(s.f&1)){s.pc=pop();return s;}
  push(s.bc);push(s.de);s.de=0x6405;s.hl=0x4f57;push(s.hl);push(0x4d16);Object.assign(s,getValueType(memory));if(pop()!==0x4d16)throw new Error('GETYPR changed return address');
  if(!(s.f&0x40)){s.pc=0x4cb3;return s;}s.hl=read(0xf7f8)|(read(0xf7f9)<<8);push(s.hl);s.bc=0x65c8;push(s.bc);s.hl=read(0xf69d)|(read(0xf69e)<<8);s.pc=0x4c67;return s;
}
