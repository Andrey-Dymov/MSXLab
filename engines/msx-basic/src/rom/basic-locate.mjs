// BASIC LOCATE $7766–$77A4. Calls to the parser and BIOS remain boundaries.
export function stepBasicLocate(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x7766:s.de=read(0xf3dc)|(read(0xf3dd)<<8);push(s.de);cp(0x2c);if(s.f&0x40)s.pc=0x777a;else call(0x521c,0x7772);break;
    case 0x7772:s.a=inc(s.a);s.de=pop();s.de=(s.a<<8)|(s.de&255);push(s.de);s.hl=(s.hl-1)&65535;call(0x0010,0x7778);break;
    case 0x7778:s.pc=(s.f&0x40)?0x779f:0x777a;break;
    case 0x777a:call(0x0008,0x777b);break;
    case 0x777c:cp(0x2c);if(s.f&0x40)s.pc=0x778b;else call(0x521c,0x7783);break;
    case 0x7783:s.a=inc(s.a);s.de=pop();s.de=(s.de&0xff00)|s.a;push(s.de);s.hl=(s.hl-1)&65535;call(0x0010,0x7789);break;
    case 0x7789:s.pc=(s.f&0x40)?0x779f:0x778b;break;
    case 0x778b:call(0x0008,0x778c);break;
    case 0x778d:call(0x521c,0x7790);break;
    case 0x7790:{s.f=logic(s.a)|0x10;const on=s.a!==0;s.a=0x79;if(!on)s.a=dec(s.a);s.pc=0x7796;break;}
    case 0x7796:push((s.a<<8)|s.f);s.a=0x1b;call(0x0018,0x779a);break;
    case 0x779a:{const af=pop();s.a=af>>>8;s.f=af&255;call(0x0018,0x779c);break;}
    case 0x779c:s.a=0x35;call(0x0018,0x779f);break;
    case 0x779f:{const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;call(0x00c6,0x77a3);break;}
    case 0x77a3:s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC LOCATE entry');
  }
  return s;
}
