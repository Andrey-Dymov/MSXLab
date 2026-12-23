// BASIC $631B–$636D: enable, disable, pause and acknowledge event traps.
export function controlBasicTrap(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const and=b=>{s.a&=b;s.f=logic(s.a)|0x10;};
  const xor=b=>{s.a^=b;s.f=logic(s.a);};
  const inc=()=>{const a=s.a;s.a=(a+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);};
  const increase=()=>{s.a=read(0xfbd8);inc();write(0xfbd8,s.a);};
  const decrease=()=>{const a=read(0xfbd8),d=a-1,v=d&255;s.a=v;s.f=(v&0xa8)|(v===0?0x40:0)|((a^1^d)&0x10)|(((a^1)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(!(s.f&1))write(0xfbd8,s.a);};
  switch(s.pc){
    case 0x631b:s.a=read(s.hl);and(4);s.a|=1;s.f=logic(s.a);cp(read(s.hl));write(s.hl,s.a);if(!(s.f&0x40)){and(4);if(s.a)increase();}break;
    case 0x632b:s.a=read(s.hl);write(s.hl,0);xor(5);if(!s.a)decrease();break;
    case 0x6331:s.a=read(s.hl);push((s.a<<8)|s.f);s.a|=2;s.f=logic(s.a);write(s.hl,s.a);{const af=pop();s.a=af>>>8;s.f=af&255;}xor(5);if(!s.a)decrease();break;
    case 0x633e:s.a=read(s.hl);and(5);cp(read(s.hl));write(s.hl,s.a);if(!(s.f&0x40)){xor(5);if(!s.a)increase();}break;
    case 0x634e:case 0x634f:increase();break;
    case 0x6358:s.a=read(s.hl);and(3);cp(read(s.hl));write(s.hl,s.a);if(!(s.f&0x40))decrease();break;
    case 0x6362:decrease();break;
    default:throw new RangeError('Unsupported BASIC trap entry');
  }
  s.iff1=true;s.iff2=true;s.pc=pop();return s;
}
