// BASIC $5CEB–$5D16: scale circle coordinates using the ROM's integer arithmetic.
export function stepBasicGraphicsCircleScale(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x5ceb:s.hl=word(0xf931);s.a=s.hl&255;s.f=logic(s.a);if(s.a){s.pc=0x5cf6;break;}s.a|=s.hl>>>8;s.f=logic(s.a);if(!s.a)[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    case 0x5cf6:s.bc=(s.bc&0xff00)|(s.de>>>8);s.de&=255;push((s.a<<8)|s.f);call(0x5d0a,0x5cfd);break;
    case 0x5cfd:{s.de=(s.de&0xff00)|0x80;add(s.de);s.de=(s.de&0xff00)|(s.bc&255);s.bc=(s.bc&0xff00)|(s.hl>>>8);const af=pop();s.a=af>>>8;s.f=af&255;call(0x5d0a,0x5d06);break;}
    case 0x5d06:s.de=(s.de&0xff00)|(s.bc&255);add(s.de);[s.de,s.hl]=[s.hl,s.de];s.pc=pop();break;
    case 0x5d0a:s.bc=(8<<8)|(s.bc&255);s.hl=0;
      for(let i=0;i<8;i++){add(s.hl);const a=s.a,sum=a+a;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(((a&15)*2>15)?0x10:0)|(((a^s.a)&0x80)?4:0)|(sum>255?1:0);if(s.f&1)add(s.de);s.bc=(s.bc-0x100)&65535;}
      s.pc=pop();break;
    default:throw new RangeError('Unsupported graphics CIRCLE scale entry');
  }
  return s;
}
