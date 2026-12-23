// BASIC BASE(), VPOKE and VPEEK: $7BCB–$7C07. VDP BIOS remains external.
export function baseAddressSlot(index) {
  if (!Number.isInteger(index) || index < 0 || index > 255) throw new RangeError('BASE index must be a byte');
  return (0xf3b3 + 2 * index) & 0xffff;
}
export function stepBasicVramAccess(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const addHL=v=>{const before=s.hl,sum=before+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const swap=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;};
  switch(s.pc){
    case 0x7bcb:call(0x0010,0x7bcc);break;
    case 0x7bcc:s.a=0x13;call(0x7c08,0x7bd1);break;
    case 0x7bd1:push(s.hl);s.de&=255;s.hl=0xf3b3;addHL(s.de);addHL(s.de);s.a=read(baseAddressSlot(s.de));s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;call(0x3236,0x7be0);break;
    case 0x7be0:s.hl=pop();s.pc=pop();break;
    case 0x7be2:call(0x4c64,0x7be5);break;
    case 0x7be5:push(s.hl);call(0x7bfe,0x7be9);break;
    case 0x7be9:swap();call(0x0008,0x7beb);break;
    case 0x7bec:call(0x521c,0x7bef);break;
    case 0x7bef:swap();call(0x004d,0x7bf3);break;
    case 0x7bf3:s.hl=pop();s.pc=pop();break;
    case 0x7bf5:call(0x7bfe,0x7bf8);break;
    case 0x7bf8:call(0x004a,0x7bfb);break;
    case 0x7bfb:s.pc=0x4fcf;break;
    case 0x7bfe:call(0x2f8a,0x7c01);break;
    case 0x7c01:s.de=0x4000;call(0x0020,0x7c05);break;
    case 0x7c05:s.pc=(s.f&1)?pop():0x7c73;break;
    default:throw new RangeError('Unsupported BASIC VRAM access entry');
  }
  return s;
}
