// BASIC $6DC6–$6E0C: scan a file input field and its delimiters.
export function stepBasicFileInputScan(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x6dc6:s.hl=0xf55e;s.bc=0xff00|(s.bc&255);s.pc=0x6dcb;break;
    case 0x6dcb:s.bc=(s.bc&0xff00)|s.a;s.a=s.de>>>8;cp(0x22);s.a=s.bc&255;if(s.f&0x40){s.pc=0x6dfc;break;}cp(13);push(s.hl);if(s.f&0x40){s.pc=0x6e27;break;}s.hl=pop();cp(10);s.pc=(s.f&0x40)?0x6ddc:0x6dfc;break;
    case 0x6ddc:s.bc=(s.bc&0xff00)|s.a;s.a=s.de&255;cp(0x2c);s.a=s.bc&255;if(!(s.f&0x40))call(0x6e61,0x6de4);else s.pc=0x6de4;break;
    case 0x6de4:call(0x6c71,0x6de7);break;
    case 0x6de7:if(s.f&1){s.pc=0x6e0d;break;}cp(10);if(s.f&0x40){s.pc=0x6ddc;break;}cp(13);if(!(s.f&0x40)){s.pc=0x6dfc;break;}s.a=s.de&255;cp(0x20);if(s.f&0x40){s.pc=0x6e08;break;}cp(0x2c);s.a=13;s.pc=(s.f&0x40)?0x6e08:0x6dfc;break;
    case 0x6dfc:s.f=logic(s.a);if(!s.a){s.pc=0x6e08;break;}cp(s.de>>>8);if(s.f&0x40){s.pc=0x6e0d;break;}cp(s.de&255);if(s.f&0x40){s.pc=0x6e0d;break;}call(0x6e61,0x6e08);break;
    case 0x6e08:call(0x6c71,0x6e0b);break;
    case 0x6e0b:s.pc=(s.f&1)?0x6e0d:0x6dcb;break;
    default:throw new RangeError('Unsupported BASIC file input scan entry');
  }
  return s;
}
