// BASIC $5A71–$5AC1: compare and process pending PAINT spans.
export function stepBasicGraphicsPaintLoop(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x5a71:s.hl=word(0xf942);s.a=read(0xf944);call(0x0117,0x5a7a);break;
    case 0x5a7a:{s.hl=word(0xf94f);s.de=word(0xf951);const a=s.hl,b=s.de,d=a-b,v=d&0xffff;s.hl=v;s.f=((v>>>8)&0xa8)|(v===0?0x40:0)|(((a^b^d)&0x1000)?0x10:0)|(((a^b)&(a^v)&0x8000)?4:0)|2|(d<0?1:0);if(v===0){s.pc=0x5abf;break;}if(d<0){s.pc=0x5aa4;break;}[s.de,s.hl]=[s.hl,s.de];s.bc=0x0100|(s.bc&255);call(0x5adc,0x5a8e);break;}
    case 0x5a8e:if(s.f&0x40){s.pc=0x5abf;break;}s.f=logic(s.a);if(s.a===0){s.pc=0x5a7a;break;}[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf942);s.a=read(0xf944);s.bc=(s.bc&0xff00)|s.a;s.a=read(0xf953);s.bc=(s.a<<8)|(s.bc&255);call(0x5ad3,0x5aa2);break;
    case 0x5aa2:s.pc=0x5a7a;break;
    case 0x5aa4:call(0x587b,0x5aa7);break;
    case 0x5aa7:{s.hl=(s.hl-2)&0xffff;const a=s.hl>>>8,sum=a+a;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((a&15)*2>15)?0x10:0)|(((a^s.a)&0x80)?4:0)|(sum>255?1:0);if(s.f&1){s.pc=0x5abf;break;}s.hl=(s.hl+1)&0xffff;push(s.hl);call(0x00ff,0x5ab2);break;}
    case 0x5aaf:call(0x00ff,0x5ab2);break;
    case 0x5ab2:s.hl=(s.hl-1)&0xffff;s.a=(s.hl>>>8)|(s.hl&255);s.f=logic(s.a);if(s.a){s.pc=0x5aaf;break;}s.de=pop();s.a=(~read(0xf953))&255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;call(0x5ace,0x5abf);break;
    case 0x5abf:s.pc=0x5a0a;break;
    default:throw new RangeError('Unsupported graphics PAINT loop entry');
  }
  return s;
}
