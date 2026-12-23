// BASIC $6844–$6860: STRING$/SPACE$ allocation and repeated-byte fill.
export function stepBasicStringFill(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x6844:s.de=pop();call(0x684d,0x6848);break;
    case 0x6848:call(0x521f,0x684b);break;
    case 0x684b:s.a=0x20;s.pc=0x684d;break;
    case 0x684d:push((s.a<<8)|s.f);s.a=s.de&255;call(0x6627,0x6852);break;
    case 0x6852:{let b=s.a;const af=pop();s.a=af>>>8;s.f=af&255;let n=(b+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((b&15)===15?0x10:0)|(b===0x7f?4:0);b=n;n=(b-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((b&15)===0?0x10:0)|(b===0x80?4:0)|2;b=n;s.bc=(b<<8)|(s.bc&255);if(b){s.hl=read(0xf699)|(read(0xf69a)<<8);do{memory.write(s.hl,s.a);s.hl=(s.hl+1)&65535;b=(b-1)&255;}while(b);s.bc&=255;}s.pc=0x6825;break;}
    default:throw new RangeError('Unsupported BASIC string fill entry');
  }
  return s;
}
