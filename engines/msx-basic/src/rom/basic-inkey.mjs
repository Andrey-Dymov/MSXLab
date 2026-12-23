// BASIC $7347–$7366: INKEY$ keyboard status and string result stages.
export function stepBasicInkey(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x7347:call(0x0010,0x7348);break;
    case 0x7348:push(s.hl);call(0x009c,0x734c);break;
    case 0x734c:if(s.f&0x40)s.pc=0x735a;else call(0x009f,0x7351);break;
    case 0x7351:push((s.a<<8)|s.f);call(0x6625,0x7355);break;
    case 0x7355:{const af=pop();s.a=af>>>8;s.f=af&255;s.de=(s.de&0xff00)|s.a;call(0x6821,0x735a);break;}
    case 0x735a:s.hl=0x3fd6;write(0xf7f8,s.hl);write(0xf7f9,s.hl>>>8);s.a=3;write(0xf663,s.a);s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC INKEY$ entry');
  }
  return s;
}
