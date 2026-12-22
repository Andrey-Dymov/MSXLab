// BASIC $67D3–$67FE. H_FRET is machine-owned; DCOMPR uses BIOS semantics.
export function freeBasicString(memory, registers, { onFreeHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x67d3,0x67d6,0x67d7,0x67ee].includes(s.pc))throw new RangeError('Unsupported free string entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return {a:r,f:(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0)};};
  const compare=(returnPC)=>{push(returnPC);let v=sub(s.hl>>>8,s.de>>>8);if(v.a===0)v=sub(s.hl&255,s.de&255);s.a=v.a;s.f=v.f;if(pop()!==returnPC)throw new Error('DCOMPR changed return address');};
  const freeDescriptor=()=>{
    push(0x67f1);if(onFreeHook)onFreeHook(memory,s);else if(read(0xff9d)!==0xc9)throw new Error('H_FRET requires a machine hook');
    if(pop()!==0x67f1)throw new Error('H_FRET changed return address');
    s.hl=word(0xf678);s.hl=(s.hl-1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);
    s.hl=(s.hl-1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl-1)&65535;
    compare(0x67fa);if(s.f&0x40)setWord(0xf678,s.hl);s.pc=pop();
  };
  if(s.pc===0x67d3){s.hl=word(0xf7f8);s.pc=0x67d6;}
  if(s.pc===0x67d6){[s.de,s.hl]=[s.hl,s.de];s.pc=0x67d7;}
  if(s.pc===0x67ee){freeDescriptor();return s;}
  push(0x67da);freeDescriptor();if(s.pc!==0x67da)throw new Error('Descriptor free changed return address');
  [s.de,s.hl]=[s.hl,s.de];if(!(s.f&0x40)){s.pc=pop();return s;}
  push(s.de);s.de=(s.bc-1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=word(0xf69b);compare(0x67e5);
  if(s.f&0x40){s.bc=(s.a<<8)|(s.bc&255);const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);setWord(0xf69b,s.hl);}
  s.hl=pop();s.pc=pop();return s;
}
