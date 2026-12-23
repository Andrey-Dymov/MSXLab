// BASIC $64EC–$6526: validate and commit CLEAR memory limits.
export function stepBasicClearMemory(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return[v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const subtract=()=>{[s.a,s.f]=sub(s.hl&255,s.de&255);s.de=(s.de&0xff00)|s.a;[s.a,s.f]=sub(s.hl>>>8,s.de>>>8,s.f&1);s.de=(s.a<<8)|(s.de&255);};
  switch(s.pc){
    case 0x64ec:{subtract();if(s.f&1){s.pc=0x6275;break;}push(s.hl);s.hl=word(0xf6c2);push(s.bc);s.bc=160;const before=s.hl,sum=before+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.bc=pop();call(0x0020,0x6500);break;}
    case 0x6500:if(!(s.f&1)){s.pc=0x6275;break;}[s.de,s.hl]=[s.hl,s.de];writeWord(0xf674,s.hl);s.hl=s.bc;writeWord(0xfc4a,s.hl);s.hl=pop();writeWord(0xf672,s.hl);s.hl=pop();call(0x62a1,0x6514);break;
    case 0x6514:s.a=read(0xf85f);call(0x7e6b,0x651a);break;
    case 0x651a:s.hl=word(0xf6a7);s.pc=0x4601;break;
    case 0x6520:subtract();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC CLEAR memory entry');
  }
  return s;
}
