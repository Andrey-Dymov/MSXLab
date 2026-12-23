// BASIC $6209–$6245: PRINT USING string fields and padding.
export function stepBasicPrintUsingString(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff),word=p=>read(p)|(read(p+1)<<8);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  switch(s.pc){
    case 0x6209:s.bc&=0xff00;s.pc=0x6211;break;
    case 0x620d:s.bc=(s.bc&0xff00)|1;s.a=0xf1;s.pc=0x6211;break;
    case 0x6210:{const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x6211;break;}
    case 0x6211:s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);call(0x6246,0x6215);break;
    case 0x6215:s.hl=pop();{const af=pop();s.a=af>>>8;s.f=af&255;}if(s.f&0x40){s.pc=0x61fe;break;}push(s.bc);call(0x4c64,0x621d);break;
    case 0x621d:call(0x3058,0x6220);break;
    case 0x6220:s.bc=pop();push(s.bc);push(s.hl);s.hl=word(0xf7f8);s.bc=(s.bc&255)<<8;s.a=s.bc>>>8;push((s.a<<8)|s.f);s.f=logic(s.a);if(s.a){call(0x6868,0x622f);break;}s.pc=0x622f;break;
    case 0x622f:call(0x667b,0x6232);break;
    case 0x6232:s.hl=word(0xf7f8);{const af=pop();s.a=af>>>8;s.f=af&255;}s.f=logic(s.a);if(!s.a){s.pc=0x61cc;break;}{const a=s.a,b=read(s.hl),d=a-b,v=d&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);}s.bc=(s.a<<8)|(s.bc&255);s.a=0x20;s.bc=(inc(s.bc>>>8)<<8)|(s.bc&255);s.pc=0x623f;break;
    case 0x623f:s.bc=(dec(s.bc>>>8)<<8)|(s.bc&255);if(s.f&0x40){s.pc=0x61cc;break;}call(0x0018,0x6244);break;
    case 0x6244:s.pc=0x623f;break;
    default:throw new RangeError('Unsupported PRINT USING string entry');
  }
  return s;
}
