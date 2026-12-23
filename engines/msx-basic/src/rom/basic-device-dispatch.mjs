// BASIC $6F8F–$6FB6: dispatch an I/O function via the selected device table.
export function stepBasicDeviceDispatch(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const addhl=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  if(s.pc===0x6f8f){push(0x6f92);s.pc=0xfec6;return s;}
  if(s.pc!==0x6f92)throw new RangeError('Unsupported BASIC device dispatch entry');
  push(s.hl);push(s.de);push((s.a<<8)|s.f);s.de=4;addhl(s.de);s.a=read(s.hl);[,s.f]=sub(s.a,0xfc,true);if(s.f&1){s.pc=0x564a;return s;}
  s.a=0xff;[s.a,s.f]=sub(s.a,read(s.hl));{const a=s.a,d=a+a;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((a^a^d)&0x10)|((~(a^a)&(a^s.a)&0x80)?4:0)|(d>255?1:0);}s.de=(s.de&0xff00)|s.a;s.hl=0x6f87;addhl(s.de);s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);{const af=pop();s.a=af>>>8;s.f=af&255;}s.hl=s.a;addhl(s.de);s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);[s.de,s.hl]=[s.hl,s.de];s.de=pop();{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;}s.pc=pop();return s;
}
