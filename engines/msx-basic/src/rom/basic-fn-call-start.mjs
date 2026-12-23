// BASIC $5040–$5063, $5065–$5068: locate FN definition and start arguments.
export function beginBasicFnCall(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x5040){push(0x5043);s.pc=0x51a1;return s;}
  if(s.pc===0x5043){s.a=read(0xf663);s.f=logic(s.a);push((s.a<<8)|s.f);write(0xf6bc,s.hl);write(0xf6bd,s.hl>>>8);[s.de,s.hl]=[s.hl,s.de];s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);if(!s.a){s.pc=0x4061;return s;}s.a=read(s.hl);cp(0x28);if(!(s.f&0x40)){s.pc=0x50f4;return s;}push(0x505c);s.pc=0x0010;return s;}
  if(s.pc===0x505c){write(0xf69d,s.hl);write(0xf69e,s.hl>>>8);[s.de,s.hl]=[s.hl,s.de];s.hl=read(0xf6bc)|(read(0xf6bd)<<8);push(0x5064);s.pc=0x0008;return s;}
  if(s.pc===0x5065){s.a=0;s.f=0x44;push((s.a<<8)|s.f);push(s.hl);[s.de,s.hl]=[s.hl,s.de];s.pc=0x5069;return s;}
  throw new RangeError('Unsupported FN call entry');
}
