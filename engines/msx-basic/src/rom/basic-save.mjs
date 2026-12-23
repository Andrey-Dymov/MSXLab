// BASIC $6BA3–$6BD9: SAVE mode selection and binary device hooks.
export function stepBasicSave(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x6ba3:call(0x6a0e,0x6ba6);break;
    case 0x6ba6:call(0xfe6c,0x6ba9);break;
    case 0x6ba9:s.hl=(s.hl-1)&65535;call(0x0010,0x6bab);break;
    case 0x6bab:s.de=(s.de&0xff00)|0x80;s.f=(s.f&0xc4)|1;if(s.f&0x40)s.pc=0x6bb7;else call(0x0008,0x6bb1);break;
    case 0x6bb2:call(0x0008,0x6bb3);break;
    case 0x6bb4:s.f=logic(s.a);s.de=(s.de&0xff00)|2;s.pc=0x6bb7;break;
    case 0x6bb7:push((s.a<<8)|s.f);s.a=s.de>>>8;cp(9);if(!(s.f&1)){s.de=(s.de&0xff00)|2;const af=pop();s.a=af>>>8;s.f=af&255;s.a=0;s.f=0x44;push((s.a<<8)|s.f);}s.pc=0x6bc2;break;
    case 0x6bc2:s.a=0;s.f=0x44;call(0x6afa,0x6bc6);break;
    case 0x6bc6:{const af=pop();s.a=af>>>8;s.f=af&255;if(s.f&1)s.pc=0x6bce;else{s.hl=(s.hl-1)&65535;call(0x0010,0x6bcb);}break;}
    case 0x6bcb:s.pc=0x522e;break;
    case 0x6bce:call(0xfe71,0x6bd1);break;
    case 0x6bd1:case 0x6bd7:s.pc=0x6e6b;break;
    case 0x6bd4:call(0xfe76,0x6bd7);break;
    default:throw new RangeError('Unsupported BASIC SAVE entry');
  }
  return s;
}
