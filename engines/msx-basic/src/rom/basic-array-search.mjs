// BASIC $5FE8–$6022: search array descriptors and validate dimensions.
export function stepBasicArraySearch(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const sub=(a,b,compare=false)=>{const d=a-b,v=d&255;return [v,(v&0x80)|((compare?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const compare=b=>{[,s.f]=sub(s.a,b,true);};
  const startCompare=()=>{s.de=word(0xf6c6);call(0x0020,0x5ff4);};
  switch(s.pc){
    case 0x5fe8:push(s.hl);push((s.a<<8)|s.f);s.pc=0x5fea;break;
    case 0x5fea:s.hl=word(0xf6c4);s.a=0x19;startCompare();break;
    case 0x5fee:{const before=s.hl,sum=before+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);startCompare();break;}
    case 0x5ff4:if(s.f&0x40){s.pc=0x6023;break;}s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;compare(s.bc&255);if(!(s.f&0x40)){s.pc=0x6005;break;}s.a=read(0xf663);compare(s.de&255);if(!(s.f&0x40)){s.pc=0x6005;break;}s.a=read(s.hl);compare(s.bc>>>8);s.pc=0x6005;break;
    case 0x6005:s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;if(!(s.f&0x40)){s.pc=0x5fee;break;}s.a=read(0xf662);s.f=logic(s.a);if(s.a){s.pc=0x405e;break;}{const af=pop();s.a=af>>>8;s.f=af&255;}s.bc=s.hl;if(s.f&0x40){s.pc=0x3297;break;}[s.a,s.f]=sub(s.a,read(s.hl));s.pc=(s.f&0x40)?0x607d:0x601d;break;
    case 0x601d:s.de=9;s.pc=0x406f;break;
    default:throw new RangeError('Unsupported BASIC array search entry');
  }
  return s;
}
