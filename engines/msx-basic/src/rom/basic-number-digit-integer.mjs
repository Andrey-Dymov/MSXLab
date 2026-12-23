import { getValueType } from './value-type.mjs';
// FIN $33A9–$33CD, entered via RST GETYPR with return $33A9.
// Integer overflow and real-number paths stop at $33CE/$33D1.
export function accumulateBasicIntegerDigit(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x28)throw new RangeError('Expected GETYPR entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const addHL=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  Object.assign(s,getValueType(memory));if(pop()!==0x33a9)throw new Error('Unexpected GETYPR return');
  if(!(s.f&0x80)){s.pc=0x33d1;return s;}
  s.hl=read(0xf7f8)|(read(0xf7f9)<<8);s.de=3277;push(0x33b3);
  [s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);pop();
  if(!(s.f&1)){s.pc=0x33ce;return s;}
  s.de=s.hl;addHL(s.hl);addHL(s.hl);addHL(s.de);addHL(s.hl);
  let af=pop();s.a=af>>>8;s.f=af&255;s.bc=(s.bc&0xff00)|s.a;addHL(s.bc);
  s.a=s.hl>>>8;s.f=logical(s.a);
  if(s.f&0x80){s.a=s.bc&255;push((s.a<<8)|s.f);s.pc=0x33ce;return s;}
  write(0xf7f8,s.hl);write(0xf7f9,s.hl>>>8);s.hl=pop();s.bc=pop();s.de=pop();s.pc=0x32b3;return s;
}
