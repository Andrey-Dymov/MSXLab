// BASIC $6742–$6762: examine a descriptor and update the current GC candidate.
export function inspectBasicGcDescriptor(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;},exchange=()=>{const v=word(s.sp);setword(s.sp,s.hl);s.hl=v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  const compare=ret=>{push(ret);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==ret)throw new Error('DCOMPR changed return address');};
  if(s.pc===0x6742){push(s.bc);s.pc=0x6743;}
  if(s.pc!==0x6743)throw new RangeError('Unsupported GC descriptor entry');
  s.a=read(s.hl);let b=s.a,p=0;while(b){p^=b&1;b>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;if(s.f&0x40){s.pc=pop();return s;}
  s.bc=s.hl;s.hl=word(0xf69b);compare(0x6751);s.hl=s.bc;if(s.f&1){s.pc=pop();return s;}
  s.hl=pop();exchange();compare(0x6757);exchange();push(s.hl);s.hl=s.bc;if(!(s.f&1)){s.pc=pop();return s;}
  s.bc=pop();pop();pop();push(s.hl);push(s.de);push(s.bc);s.pc=pop();return s;
}
