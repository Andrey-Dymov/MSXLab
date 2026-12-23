// BASIC $5E66–$5E86: scale a signed DRAW displacement with ROM rounding.
export function stepBasicGraphicsDrawScale(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x5e66:{s.a=read(0xfcbc);s.f=logic(s.a);if(!s.a){s.pc=pop();break;}s.hl=0;
      while(s.a){const before=s.hl,sum=before+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);const a=s.a;s.a=(a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;}
      [s.de,s.hl]=[s.hl,s.de];const a=s.de>>>8,sum=a+a;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((a&15)*2>15)?0x10:0)|(((a^s.a)&0x80)?4:0)|(sum>255?1:0);push((s.a<<8)|s.f);if(s.f&1)s.de=(s.de-1)&65535;call(0x59b4,0x5e7c);break;}
    case 0x5e79:call(0x59b4,0x5e7c);break;
    case 0x5e7c:call(0x59b4,0x5e7f);break;
    case 0x5e7f:{const af=pop();s.a=af>>>8;s.f=af&255;if(s.f&1){s.a=(s.de>>>8)|0xc0;s.f=logic(s.a);s.de=(((s.a<<8)|(s.de&255))+1)&65535;}s.pc=pop();break;}
    default:throw new RangeError('Unsupported graphics DRAW scale entry');
  }
  return s;
}
