// BASIC $6763–$6786: move the selected string and update its descriptor.
// Memory movement $6253 remains an explicit boundary.
export function moveBasicGcString(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x6763){s.de=pop();s.hl=pop();s.a=(s.hl>>>8)|(s.hl&255);let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);if(s.a===0){s.pc=pop();return s;}s.hl=(s.hl-1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl-1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);push(s.hl);s.hl=(s.hl-1)&65535;s.hl=read(s.hl);const sum=s.hl+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((sum&0xfff)<(s.bc&0xfff))?0x10:0)|(sum>65535?1:0);s.de=s.bc;s.hl=(s.hl-1)&65535;s.bc=s.hl;s.hl=word(0xf69b);push(0x677d);s.pc=0x6253;return s;}
  if(s.pc===0x677d){s.hl=pop();write(s.hl,s.bc);s.hl=(s.hl+1)&65535;write(s.hl,s.bc>>>8);s.hl=(s.bc-1)&65535;s.pc=0x66b9;return s;}
  throw new RangeError('Unsupported GC move entry');
}
