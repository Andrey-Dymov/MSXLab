// BASIC $6082–$60AC: validate subscripts and compute an array element address.
export function stepBasicArrayIndex(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&0xffff;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  switch(s.pc){
    case 0x6082:s.hl=pop();s.pc=0x6083;
    case 0x6083:s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;{const top=word(s.sp);writeWord(s.sp,s.hl);s.hl=top;}push((s.a<<8)|s.f);call(0x0020,0x608a);break;
    case 0x608a:if(!(s.f&1)){s.pc=0x601d;break;}call(0x314a,0x6090);break;
    case 0x6090:{add(s.de);const af=pop();s.a=af>>>8;s.f=af&255;const a=s.a;s.a=(a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;s.bc=s.hl;s.pc=s.a?0x6082:0x6097;break;}
    case 0x6097:{s.a=read(0xf663);s.bc=s.hl;add(s.hl);const a=s.a,b=4,d=a-b,v=d&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(s.f&1){s.pc=0x60a5;break;}add(s.hl);if(s.f&0x40){s.pc=0x60aa;break;}add(s.hl);s.pc=0x60a5;break;}
    case 0x60a5:s.f=logic(s.a);if(s.f&4)add(s.bc);s.pc=0x60aa;break;
    case 0x60aa:s.bc=pop();add(s.bc);[s.de,s.hl]=[s.hl,s.de];s.pc=0x60ad;break;
    default:throw new RangeError('Unsupported BASIC array indexing entry');
  }
  return s;
}
