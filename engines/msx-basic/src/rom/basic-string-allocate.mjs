// BASIC $668E–$66B5: allocate string space or request garbage collection.
// Garbage collection $66B6 and error handling $406F are boundaries.
export function allocateBasicStringSpace(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x668e){let x=s.a,p=0;while(x){p^=x&1;x>>>=1;}s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(p?0:4);s.bc=(s.bc&0xff00)|0xf1;s.pc=0x6691;}
  if(s.pc===0x6690){const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x6691;}
  if(s.pc!==0x6691)throw new RangeError('Unsupported string allocator entry');
  push((s.a<<8)|s.f);s.hl=word(0xf674);[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf69b);s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;s.bc=0xff00|s.a;const sum=s.hl+s.bc;s.hl=(sum+1)&65535;
  push(0x66a0);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x66a0)throw new Error('DCOMPR changed return address');
  if(!(s.f&1)){setword(0xf69b,s.hl);s.hl=(s.hl+1)&65535;[s.de,s.hl]=[s.hl,s.de];const af=pop();s.a=af>>>8;s.f=af&255;s.pc=pop();return s;}
  const af=pop();s.a=af>>>8;s.f=af&255;s.de=14;if(s.f&0x40){s.pc=0x406f;return s;}s.f=0x42|(s.a&0x28);push((s.a<<8)|s.f);s.bc=0x6690;push(s.bc);s.pc=0x66b6;return s;
}
