// BASIC $6AFA–$6B23: open a channel through its device hook and dispatcher.
export function stepBasicOpenChannel(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x6afa:push(s.de);
    case 0x6afb:s.hl=(s.hl-1)&65535;s.de=(s.de&0xff00)|s.a;call(0x0010,0x6afe);break;
    case 0x6afe:if(!(s.f&0x40)){s.pc=0x4055;break;}{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;}s.a=s.de&255;push((s.a<<8)|s.f);push(s.hl);call(0x6a6d,0x6b08);break;
    case 0x6b08:if(!(s.f&0x40)){s.pc=0x6e6e;break;}s.de=pop();s.a=s.de>>>8;cp(9);call(0xfe5d,0x6b12);break;
    case 0x6b12:if(s.f&1){s.pc=0x6e80;break;}push(s.hl);s.bc=4;{const old=s.hl,sum=old+4;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+4>0xfff)?0x10:0)|(sum>65535?1:0);}write(s.hl,s.de>>>8);s.a=0;s.hl=pop();call(0x6f8f,0x6b21);break;
    case 0x6b21:{const af=pop();s.a=af>>>8;s.f=af&255;s.hl=pop();s.pc=pop();break;}
    default:throw new RangeError('Unsupported BASIC OPEN channel entry');
  }
  return s;
}
