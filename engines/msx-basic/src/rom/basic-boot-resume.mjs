// BASIC startup/re-entry $7D14–$7D28. Extensions and startup screen are boundaries.
// J7D17 assumes BOTTOM points to initialized, writable BASIC RAM.
export function stepBasicBootResume(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x7d14:call(0x7d75,0x7d17);break;
    case 0x7d17:s.hl=read(0xfc48)|(read(0xfc49)<<8);s.a=0;s.f=0x44;write(s.hl,0);s.hl=(s.hl+1)&0xffff;write(0xf676,s.hl);write(0xf677,s.hl>>>8);call(0x6287,0x7d23);break;
    case 0x7d23:call(0x7d29,0x7d26);break;
    case 0x7d26:s.pc=0x411f;break;
    default:throw new RangeError('Unsupported BASIC startup/re-entry');
  }
  return s;
}
