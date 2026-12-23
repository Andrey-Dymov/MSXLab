// BASIC TIME / CSRLIN, ROM $7900–$791A. Timer and BIOS/parser are boundaries.
export function stepBasicTimeCsrlin(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x7900:call(0x0010,0x7901);break;
    case 0x7901:push(s.hl);s.hl=read(0xfc9e)|(read(0xfc9f)<<8);call(0x3236,0x7908);break;
    case 0x7908:s.hl=pop();s.pc=pop();break;
    case 0x790a:call(0x0010,0x790b);break;
    case 0x790b:push(s.hl);s.a=read(0xf3dc);s.pc=0x7932;break;
    case 0x7911:call(0x0008,0x7912);break;
    case 0x7913:call(0x542f,0x7916);break;
    case 0x7916:write(0xfc9e,s.de);write(0xfc9f,s.de>>>8);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC TIME/CSRLIN entry');
  }
  return s;
}
