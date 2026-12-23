// BASIC $4F78–$4F90, $4F97–$4F9A, $4FA1–$4FA4, $4FAB–$4FB2.
export function dispatchBasicLogicalOperation(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x4f78){s.a=s.bc>>>8;push((s.a<<8)|s.f);push(0x4f7d);s.pc=0x2f8a;return s;}
  if(s.pc===0x4f7d){const af=pop();s.a=af>>>8;s.f=af&255;s.de=pop();cp(0x7a);if(s.f&0x40){s.pc=0x323a;return s;}cp(0x7b);if(s.f&0x40){s.pc=0x31e6;return s;}s.bc=0x4fd1;push(s.bc);cp(0x46);if(s.f&0x40){s.pc=0x4f91;return s;}s.pc=0x4f97;}
  if(s.pc===0x4f97){cp(0x50);if(s.f&0x40){s.pc=0x4f9b;return s;}s.pc=0x4fa1;}
  if(s.pc===0x4fa1){cp(0x3c);if(s.f&0x40){s.pc=0x4fa5;return s;}s.pc=0x4fab;}
  if(s.pc===0x4fab){cp(0x32);if(!(s.f&0x40)){s.pc=0x4fb7;return s;}s.a=(s.de&255)^(s.hl&255);s.f=logic(s.a);s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;s.hl=(s.hl&0xff00)|s.a;s.pc=0x4fb3;return s;}
  throw new RangeError('Unsupported logical operation dispatch entry');
}
