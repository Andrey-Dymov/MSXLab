// BASIC $314A–$3166: unsigned 16-bit multiply, with original overflow exit.
export function multiplyBasicUnsigned(memory, registers) {
  const s={...registers},read=p=>memory.read(p&0xffff);
  const write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&0xffff;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const add=value=>{const before=s.hl,sum=before+value;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(value&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  push(s.hl);s.hl=0;s.a=(s.bc>>>8)|(s.bc&255);s.f=logic(s.a);
  if(s.a){s.a=16;do{add(s.hl);if(s.f&1){s.pc=0x601d;return s;}[s.de,s.hl]=[s.hl,s.de];add(s.hl);[s.de,s.hl]=[s.hl,s.de];if(s.f&1){add(s.bc);if(s.f&1){s.pc=0x601d;return s;}}const a=s.a;s.a=(a-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;}while(s.a);}
  [s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.pc=pop();return s;
}
