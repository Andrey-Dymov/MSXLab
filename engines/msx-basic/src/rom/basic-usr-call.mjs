// BASIC $4FD5–$4FF3: prepare a call to a user-provided machine routine.
export function stepBasicUsrCall(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x4fd5){push(0x4fd8);s.pc=0x4ff4;return s;}
  if(s.pc===0x4fd8){push(s.de);push(0x4fdc);s.pc=0x4e87;return s;}
  if(s.pc===0x4fdc){const w=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=w;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=0x3297;push(s.hl);push(s.de);s.a=read(0xf663);push((s.a<<8)|s.f);const b=3,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);if(s.f&0x40){push(0x4fee);s.pc=0x67d3;return s;}s.pc=0x4fee;}
  if(s.pc===0x4fee){const af=pop();s.a=af>>>8;s.f=af&255;[s.de,s.hl]=[s.hl,s.de];s.hl=0xf7f6;s.pc=pop();return s;}
  throw new RangeError('Unsupported USR call entry');
}
