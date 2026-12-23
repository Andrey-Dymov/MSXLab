// BASIC VDP statement/function $7B37–$7B59; hardware WRTVDP is a BIOS boundary.
const VDP_REGISTER_SHADOW = 0xf3df;
export function stepBasicVdpAccess(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const add16=b=>{const a=s.hl,d=a+b;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(b&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  switch(s.pc){
    case 0x7b37:s.a=7;call(0x7c08,0x7b3c);break;
    case 0x7b3c:push(s.de);call(0x0008,0x7b3e);break;
    case 0x7b3f:call(0x521c,0x7b42);break;
    case 0x7b42:s.bc=pop();s.bc=(s.a<<8)|(s.bc&255);s.pc=0x0047;break;
    case 0x7b47:call(0x0010,0x7b48);break;
    case 0x7b48:s.a=8;call(0x7c08,0x7b4d);break;
    case 0x7b4d:push(s.hl);s.de&=255;s.hl=VDP_REGISTER_SHADOW;add16(s.de);s.a=read(s.hl);call(0x4fcf,0x7b58);break;
    case 0x7b58:s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC VDP access entry');
  }
  return s;
}
