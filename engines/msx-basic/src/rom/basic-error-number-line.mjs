import { getBasicCharacter } from './get-basic-character.mjs';
// $4DFD–$4E14: ERR/ERL values, with numeric conversions as boundaries.
export function stepBasicErrorNumberLine(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const next=ret=>{push(ret);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==ret)throw new Error('CHRGTR changed return address');};
  if(s.pc===0x4dfd){next(0x4dfe);s.a=read(0xf414);push(s.hl);push(0x4e05);s.pc=0x4fcf;return s;}
  if(s.pc===0x4e07){const b=0xe1,d=s.a-b;s.f=(d&0x80)|(b&0x28)|(d===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^d)&0x80)?4:0)|2|(d<0?1:0);if(s.a!==b){s.pc=0x4e15;return s;}next(0x4e0c);push(s.hl);s.hl=read(0xf6b3)|(read(0xf6b4)<<8);push(0x4e13);s.pc=0x3236;return s;}
  if(s.pc===0x4e05||s.pc===0x4e13){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported ERR/ERL entry');
}
