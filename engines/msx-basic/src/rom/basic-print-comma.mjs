// $4A94–$4AC5: compute PRINT comma zone, yielding to H_COMP, ISFLIO,
// newline or the shared space-output loop. Resume after each external call.
export function stepBasicPrintComma(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x4a94){push(0x4a97);s.pc=0xff57;return s;}
  if(s.pc===0x4a97){s.bc=8;const before=read(0xf864)|(read(0xf865)<<8),sum=before+8;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+8>0xfff)?0x10:0)|(sum>65535?1:0);push(0x4aa1);s.pc=0x014a;return s;}
  if(s.pc===0x4aa1){
    s.a=read(s.hl);
    if(s.f&0x40){s.a=read(0xf416);s.f=logical(s.a);if(s.a){s.a=read(0xf415);s.f=cp(s.a,0xee);}else{s.a=read(0xf3b2);s.bc=(s.a<<8)|(s.bc&255);s.a=read(0xf661);s.f=cp(s.a,s.bc>>>8);}s.pc=0x4ab9;}
    else s.pc=0x4abf;
  }
  if(s.pc===0x4ab9){if(!(s.f&1)){push(0x4abc);s.pc=0x7328;return s;}s.pc=0x4abc;}
  if(s.pc===0x4abc){if(!(s.f&1)){s.pc=0x4afa;return s;}s.pc=0x4abf;}
  if(s.pc===0x4abf){
    do {const a=s.a,d=a-14,r=d&255;s.a=r;s.f=(r&0xa8)|(r===0?0x40:0)|((a^14^d)&0x10)|(((a^14)&(a^r)&0x80)?4:0)|2|(d<0?1:0);} while(!(s.f&1));
    s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;s.pc=0x4af3;return s;
  }
  throw new RangeError('Unsupported PRINT comma entry');
}
