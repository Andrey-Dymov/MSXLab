// BASIC $73E5–$7412: PLAY setup and musical string preparation.
export function stepBasicPlayStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x73e5:call(0xffc5,0x73e8);break;
    case 0x73e8:{push(s.hl);s.hl=0x752e;write(0xf956,s.hl);write(0xf957,s.hl>>>8);s.a=0;write(0xfb35,0);const old=0xfff6,sum=old+s.sp;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.sp&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);write(0xfb36,s.hl);write(0xfb37,s.hl>>>8);s.hl=pop();push((s.a<<8)|s.f);s.pc=0x73fd;break;}
    case 0x73fd:call(0x4c64,0x7400);break;
    case 0x7400:{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;push(s.hl);call(0x67d0,0x7405);break;}
    case 0x7405:call(0x2edf,0x7408);break;
    case 0x7408:s.a=s.de&255;s.f=logic(s.a);if(!s.a){s.de=0xe401;s.bc=0x7373;}s.pc=0x7413;break;
    default:throw new RangeError('Unsupported BASIC PLAY start entry');
  }
  return s;
}
