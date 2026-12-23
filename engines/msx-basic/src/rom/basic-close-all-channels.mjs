// $6C1C–$6C29 and $6BE7–$6BFA: iterate channel close calls.
// Individual devices remain at $6B24 and its external hook boundaries.
export function closeAllBasicChannelsStep(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x6c1c){s.a=read(0xf87c);s.f=logical(s.a);if(s.f&0x80){s.pc=pop();return s;}s.bc=0x6b24;s.a=0;s.f=0x44;s.a=read(0xf85f);push(s.hl);s.pc=0x6bea;}
  if(s.pc===0x6bf3){const af=pop();s.a=af>>>8;s.f=af&255;s.bc=pop();const old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;if(s.f&0x80){s.hl=pop();s.pc=pop();return s;}s.pc=0x6bea;}
  if(s.pc===0x6bea){push(s.bc);push((s.a<<8)|s.f);s.de=0x6bf3;push(s.de);push(s.bc);s.f=logical(s.a);s.pc=pop();return s;}
  throw new RangeError('Unsupported close-all entry');
}
