// BASIC $4D79–$4D86 and $4D9A–$4DA3: select single-precision operation.
export function dispatchBasicSingleOperation(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const add=(a,b,c=0)=>{const d=a+b+c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x4d9a){push(0x4d9d);s.pc=0x2fb2;return s;}
  if(s.pc===0x4d9d){s.bc=pop();s.de=pop();s.pc=0x4d9f;}
  if(s.pc===0x4d9f){s.hl=0x3d5d;s.pc=0x4d79;}
  if(s.pc!==0x4d79)throw new RangeError('Unsupported single operation entry');
  s.a=read(0xf664);const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);
  [s.a,s.f]=add(s.a,s.hl&255);s.hl=(s.hl&0xff00)|s.a;
  [s.a,s.f]=add(s.a,s.hl>>>8,s.f&1);[s.a,s.f]=sub(s.a,s.hl&255);s.hl=(s.a<<8)|(s.hl&255);
  s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;s.pc=s.hl;return s;
}
