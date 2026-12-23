// BASIC $5D17–$5D6D: parse and convert a CIRCLE arc angle.
export function stepBasicGraphicsCircleArgument(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x5d17:s.hl=(s.hl-1)&65535;call(0x0010,0x5d19);break;
    case 0x5d19:if(s.f&0x40){s.pc=pop();break;}call(0x0008,0x5d1b);break;
    case 0x5d1c:{const a=s.a,b=0x2c,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(v===0){s.pc=pop();break;}push(s.bc);call(0x4c64,0x5d23);break;}
    case 0x5d23:{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;push(s.hl);call(0x2fb2,0x5d28);break;}
    case 0x5d28:s.bc=pop();s.hl=0xf7f6;s.a=read(s.hl);s.f=logic(s.a);if(s.a&0x80){s.a&=0x7f;s.f=logic(s.a)|0x10;write(s.hl,s.a);s.hl=0xf935;s.a=read(s.hl)|(s.bc&255);s.f=logic(s.a);write(s.hl,s.a);}s.pc=0x5d3a;break;
    case 0x5d3a:s.bc=0x1540;s.de=0x5591;call(0x325c,0x5d43);break;
    case 0x5d43:call(0x5d63,0x5d46);break;
    case 0x5d46:if(s.f&0x40){s.pc=0x475a;break;}call(0x2eb1,0x5d4c);break;
    case 0x5d4c:s.hl=word(0xf936);add(s.hl);add(s.hl);add(s.hl);call(0x2f99,0x5d55);break;
    case 0x5d55:call(0x2fb2,0x5d58);break;
    case 0x5d58:s.bc=pop();s.de=pop();call(0x325c,0x5d5d);break;
    case 0x5d5d:call(0x2f8a,0x5d60);break;
    case 0x5d60:s.de=pop();[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    case 0x5d63:s.bc=0x1041;s.de=0;call(0x2f21,0x5d6c);break;
    case 0x5d6c:{const a=s.a;s.a=(a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;s.pc=pop();break;}
    default:throw new RangeError('Unsupported graphics CIRCLE argument entry');
  }
  return s;
}
