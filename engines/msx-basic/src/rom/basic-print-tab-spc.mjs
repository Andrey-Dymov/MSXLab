// BASIC $4AC6–$4AF2: TAB/SPC entry and positioning after argument parsing.
// Argument evaluator, syntax checker and ISFLIO are explicit call boundaries.
export function stepBasicPrintTabSpc(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x4ac6){push((s.a<<8)|s.f);push(0x4aca);s.pc=0x521b;return s;}
  if(s.pc===0x4aca){push(0x4acb);s.pc=0x0008;return s;}
  if(s.pc===0x4acc){s.hl=(s.hl-1)&65535;const af=pop();s.a=af>>>8;s.f=af&255;[s.a,s.f]=sub(s.a,0xdf);push(s.hl);
    if(s.f&0x40)s.pc=0x4aef;
    else{s.bc=8;const before=read(0xf864)|(read(0xf865)<<8),sum=before+8;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+8>0xfff)?0x10:0)|(sum>65535?1:0);push(0x4add);s.pc=0x014a;return s;}}
  if(s.pc===0x4add){s.a=read(s.hl);if(!(s.f&0x40))s.pc=0x4aef;else{s.a=read(0xf416);s.f=logical(s.a);s.a=read(s.a?0xf415:0xf661);s.pc=0x4aef;}}
  if(s.pc===0x4aef){s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;const a=s.a,b=s.de&255,d=a+b,r=d&255;s.a=r;s.f=(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^r)&0x80)?4:0)|(d>255?1:0);s.pc=(s.f&1)?0x4af3:0x4afa;return s;}
  throw new RangeError('Unsupported PRINT TAB/SPC entry');
}
