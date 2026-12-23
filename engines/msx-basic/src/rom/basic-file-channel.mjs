// BASIC $6A6A–$6A9D: locate and inspect a file-channel control block.
export function stepBasicFileChannel(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const add=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  switch(s.pc){
    case 0x6a6a:call(0x521f,0x6a6d);break;
    case 0x6a6d:s.hl=(s.hl&0xff00)|s.a;s.a=read(0xf85f);cp(s.hl&255);if(s.f&1){s.pc=0x6e7d;break;}s.hl&=255;add(s.hl);[s.de,s.hl]=[s.hl,s.de];s.hl=read(0xf860)|(read(0xf861)<<8);add(s.de);s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;s.a=read(0xf87c);s.a=inc(s.a);if(s.f&0x40){s.pc=pop();break;}s.a=read(s.hl);s.f=logic(s.a);if(s.f&0x40){s.pc=pop();break;}push(s.hl);s.de=4;add(s.de);s.a=read(s.hl);cp(9);if(!(s.f&1)){s.pc=0x6a99;break;}call(0xfe4e,0x6a96);break;
    case 0x6a96:s.pc=0x6e80;break;
    case 0x6a99:s.hl=pop();s.a=read(s.hl);s.f=logic(s.a);s.f=(s.f&0xc4)|1;s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC file channel entry');
  }
  return s;
}
