import { getValueType } from './value-type.mjs';
// $34A1–$34BF and $3752–$375E: select decimal digit placement.
export function beginBasicFormatDigits(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x34a1)throw new RangeError('Unsupported decimal format entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=(a,b)=>{const [,f]=sub(a,b);return (f&~0x28)|(b&0x28);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  push(s.hl);push(0x34a5);push(0x3753);Object.assign(s,getValueType(memory));if(pop()!==0x3753)throw new Error('GETYPR changed return address');
  s.hl=0xf7fd;s.bc=0x0e00|(s.bc&255);if(s.f&1){s.hl=0xf7f9;s.bc=0x0600|(s.bc&255);}if(pop()!==0x34a5)throw new Error('Precision check changed return address');
  let d=inc(s.bc>>>8);s.de=(d<<8)|(s.de&255);s.bc=0x0300;s.a=read(0xf7f6);[s.a,s.f]=sub(s.a,0x3f);
  if(!(s.f&1)){d=inc(s.de>>>8);s.de=(d<<8)|(s.de&255);s.f=cp(s.a,d);if(s.f&1){s.a=inc(s.a);s.bc=(s.a<<8)|(s.bc&255);s.a=2;}}
  [s.a,s.f]=sub(s.a,2);s.hl=pop();push((s.a<<8)|s.f);push(0x34c0);s.pc=0x368e;return s;
}
