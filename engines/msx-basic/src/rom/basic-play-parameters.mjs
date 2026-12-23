// BASIC PLAY parameter handlers, ROM $7586–$759D and $75BE–$75FB.
export function stepBasicPlayParameters(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const setE=v=>{s.de=(s.de&0xff00)|(v&255);};
  switch(s.pc){
    case 0x7586:if(!(s.f&1))setE(8);s.pc=0x758a;break;
    case 0x758a:s.a=15;cp(s.de&255);s.pc=(s.f&1)?0x75df:0x758f;break;
    case 0x758f:s.a=s.de>>>8;s.f=logic(s.a);if(s.a)s.pc=0x75df;else{s.hl=(s.hl&0xff00)|0x12;call(0x0153,0x7598);}break;
    case 0x7598:s.a=0x40&read(s.hl);s.f=logic(s.a)|0x10;s.a|=s.de&255;s.f=logic(s.a);write(s.hl,s.a);s.pc=pop();break;
    case 0x75be:s.a=s.de&255;cp(16);if(!(s.f&1)){s.pc=0x75df;break;}s.a|=16;s.f=logic(s.a);setE(s.a);s.pc=0x758f;break;
    case 0x75c8:if(!(s.f&1))setE(4);s.pc=0x75cc;break;
    case 0x75cc:s.a=s.de&255;cp(65);if(!(s.f&1)){s.pc=0x75df;break;}s.hl=(s.hl&0xff00)|0x10;s.pc=0x75d3;break;
    case 0x75d3:call(0x0153,0x75d6);break;
    case 0x75d6:s.a=s.de>>>8;s.f=logic(s.a);if(s.a){s.pc=0x75df;break;}s.a|=s.de&255;s.f=logic(s.a);if(!s.a){s.pc=0x75df;break;}write(s.hl,s.a);s.pc=pop();break;
    case 0x75df:call(0x475a,0x75e2);break;
    case 0x75e2:if(!(s.f&1))setE(120);s.pc=0x75e6;break;
    case 0x75e6:s.a=s.de&255;cp(32);if(s.f&1){s.pc=0x75df;break;}s.hl=(s.hl&0xff00)|0x11;s.pc=0x75d3;break;
    case 0x75ef:if(!(s.f&1))setE(4);s.pc=0x75f3;break;
    case 0x75f3:s.a=s.de&255;cp(9);if(!(s.f&1)){s.pc=0x75df;break;}s.hl=(s.hl&0xff00)|0x0f;s.pc=0x75d3;break;
    default:throw new RangeError('Unsupported BASIC PLAY parameter entry');
  }
  return s;
}
