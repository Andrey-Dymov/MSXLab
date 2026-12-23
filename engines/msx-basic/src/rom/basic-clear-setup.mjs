// BASIC $64AF–$64EB: parse CLEAR memory settings and validate its top address.
export function stepBasicClearSetup(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x64af:if(s.f&0x40){s.pc=0x62a1;break;}call(0x4756,0x64b5);break;
    case 0x64b5:s.hl=(s.hl-1)&65535;call(0x0010,0x64b7);break;
    case 0x64b7:push(s.hl);s.hl=word(0xfc4a);s.bc=s.hl;s.hl=word(0xf672);if(s.f&0x40){s.pc=0x64ec;break;}s.hl=pop();call(0x0008,0x64c4);break;
    case 0x64c5:push(s.de);call(0x542f,0x64c9);break;
    case 0x64c9:s.hl=(s.hl-1)&65535;call(0x0010,0x64cb);break;
    case 0x64cb:if(!(s.f&0x40)){s.pc=0x4055;break;}{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;}[s.de,s.hl]=[s.hl,s.de];s.a=s.hl>>>8;s.f=logic(s.a)|0x10;if(!(s.f&0x80)){s.pc=0x475a;break;}push(s.de);s.de=0xf381;call(0x0020,0x64da);break;
    case 0x64da:if(!(s.f&1)){s.pc=0x475a;break;}s.de=pop();push(s.hl);s.bc=0xfef5;s.a=read(0xf85f);s.pc=0x64e5;break;
    case 0x64e5:for(let i=0;i<256;i++){const before=s.hl,sum=before+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);const a=s.a;s.a=(a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;if(s.f&0x80){s.pc=0x64ea;return s;}}throw Error('CLEAR channel calculation overflow');
    case 0x64ea:s.bc=pop();s.hl=(s.hl-1)&65535;s.pc=0x64ec;break;
    default:throw new RangeError('Unsupported BASIC CLEAR setup entry');
  }
  return s;
}
