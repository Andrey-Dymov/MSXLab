// BASIC $6527–$6556 and $65B6–$65C7: find and finish NEXT loop frames.
export function stepBasicNextStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const dec=a=>{const v=(a-1)&255;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;return v;};
  const addHL=v=>{const before=s.hl,sum=before+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x6527:s.de=0;s.pc=0x652a;break;
    case 0x652a:if(!(s.f&0x40)){call(0x5ea4,0x652d);break;}s.pc=0x652d;break;
    case 0x652d:writeWord(0xf6a7,s.hl);call(0x3fe2,0x6533);break;
    case 0x6533:if(!(s.f&0x40)){s.pc=0x405b;break;}s.sp=s.hl;push(s.de);s.a=read(s.hl);push((s.a<<8)|s.f);s.hl=(s.hl+1)&65535;push(s.de);s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.f=logic(s.a);if(s.f&0x80){s.pc=0x656b;break;}s.a=dec(s.a);if(s.a===0){s.bc=8;addHL(s.bc);}s.pc=0x6549;break;
    case 0x6549:{const a=s.a,b=4,sum=a+b;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((a&15)+(b&15)>15)?0x10:0)|((~(a^b)&(a^s.a)&0x80)?4:0)|(sum>255?1:0);write(0xf663,s.a);call(0x2f08,0x6551);break;}
    case 0x6551:[s.de,s.hl]=[s.hl,s.de];{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;}push(s.hl);call(0x0028,0x6555);break;
    case 0x6555:s.pc=(s.f&1)?0x6557:0x65a5;break;
    case 0x65b6:s.sp=s.hl;writeWord(0xf6b1,s.hl);[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf6a7);s.a=read(s.hl);{const a=s.a,b=0x2c,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);}if(!(s.f&0x40)){s.pc=0x4601;break;}call(0x0010,0x65c5);break;
    case 0x65c5:call(0x652a,0x65c8);break;
    default:throw new RangeError('Unsupported BASIC NEXT entry');
  }
  return s;
}
