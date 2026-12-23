// BASIC MAX FILES statement, ROM $7E4B–$7E6A.
// Syntax/number parsing, channel closing/allocation and interpreter reset are boundaries.
export function stepBasicMaxFiles(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x7e4b:call(0x0008,0x7e4c);break;
    case 0x7e4d:call(0x0008,0x7e4e);break;
    case 0x7e4f:call(0x521c,0x7e52);break;
    case 0x7e52:if(!(s.f&0x40)){s.pc=0x4055;break;}cp(16);if(!(s.f&1)){s.pc=0x475a;break;}write(0xf6a7,s.hl);write(0xf6a8,s.hl>>>8);push((s.a<<8)|s.f);call(0x6c1c,0x7e61);break;
    case 0x7e61:{const af=pop();s.a=af>>>8;s.f=af&255;call(0x7e6b,0x7e65);break;}
    case 0x7e65:call(0x62a7,0x7e68);break;
    case 0x7e68:s.pc=0x4601;break;
    default:throw new RangeError('Unsupported BASIC MAX FILES entry');
  }
  return s;
}
