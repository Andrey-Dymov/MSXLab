// BASIC $60B1–$60DB: initialize and restart a PRINT USING format string.
export function stepBasicPrintUsingStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x60b1:call(0x4c65,0x60b4);break;
    case 0x60b4:call(0x3058,0x60b7);break;
    case 0x60b7:call(0x0008,0x60b8);break;
    case 0x60b9:[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf7f8);s.pc=0x60c7;break;
    case 0x60bf:s.a=read(0xf6a6);s.f=logic(s.a);if(!s.a){s.pc=0x60d2;break;}s.de=pop();[s.de,s.hl]=[s.hl,s.de];s.pc=0x60c7;break;
    case 0x60c7:{push(s.hl);s.a=0;write(0xf6a6,0);s.a=1;s.f=0;push((s.a<<8)|s.f);push(s.de);const b=read(s.hl);s.bc=(b<<8)|(s.bc&255);s.f=(b&0xa8)|(b===0?0x40:0)|((b&15)===15?0x10:0)|(b===0x7f?4:0)|2;s.pc=0x60d2;break;}
    case 0x60d2:if(s.f&0x40){s.pc=0x475a;break;}s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;s.pc=0x60f6;break;
    default:throw new RangeError('Unsupported PRINT USING entry');
  }
  return s;
}
