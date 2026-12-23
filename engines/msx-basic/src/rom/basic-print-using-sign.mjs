// BASIC $6246–$624F: optionally output the pending plus sign.
export function stepBasicPrintUsingSign(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  switch(s.pc){
    case 0x6246:{push((s.a<<8)|s.f);const a=s.de>>>8;let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;s.f=(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);s.a=0x2b;if(a){push(0x624e);s.pc=0x0018;}else s.pc=0x624e;break;}
    case 0x624e:{const af=pop();s.a=af>>>8;s.f=af&255;s.pc=pop();break;}
    default:throw new RangeError('Unsupported PRINT USING sign entry');
  }
  return s;
}
