// BASIC $6557–$65B5: update and compare NEXT loop values.
export function stepBasicNextValue(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const exchangeStack=()=>{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;};
  switch(s.pc){
    case 0x6557:call(0x2ed6,0x655a);break;
    case 0x655a:call(0x324e,0x655d);break;
    case 0x655d:s.hl=pop();call(0x2ee8,0x6561);break;
    case 0x6561:s.hl=pop();call(0x2edf,0x6565);break;
    case 0x6565:push(s.hl);call(0x2f21,0x6569);break;
    case 0x6569:s.pc=0x6594;break;
    case 0x656b:{s.bc=12;const before=s.hl,sum=before+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;exchangeStack();s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);push(s.hl);s.hl=s.bc;call(0x3172,0x657d);break;}
    case 0x657d:{s.a=read(0xf663);const a=s.a,b=2,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(!(s.f&0x40)){s.pc=0x4067;break;}[s.de,s.hl]=[s.hl,s.de];s.hl=pop();write(s.hl,s.de>>>8);s.hl=(s.hl-1)&65535;write(s.hl,s.de);s.hl=pop();push(s.de);s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;exchangeStack();call(0x2f4d,0x6594);break;}
    case 0x6594:{s.hl=pop();s.bc=pop();const a=s.a,b=s.bc>>>8,d=a-b,v=d&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);call(0x2edf,0x659a);break;}
    case 0x659a:if(s.f&0x40){s.pc=0x65b6;break;}[s.de,s.hl]=[s.hl,s.de];writeWord(0xf41c,s.hl);s.hl=s.bc;s.pc=0x45fd;break;
    case 0x65a5:call(0x2697,0x65a8);break;
    case 0x65a8:s.hl=pop();call(0x2f10,0x65ac);break;
    case 0x65ac:s.hl=pop();call(0x2eef,0x65b0);break;
    case 0x65b0:push(s.de);call(0x2f5c,0x65b4);break;
    case 0x65b4:s.pc=0x6594;break;
    default:throw new RangeError('Unsupported BASIC NEXT value entry');
  }
  return s;
}
