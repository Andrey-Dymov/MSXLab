// BASIC $290A–$2924: packed-BCD trial subtraction and restoring correction.
export function stepBasicDecimalDivideTrial(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b,c)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x290a){do{s.a=read(s.de);[s.a,s.f]=sub(s.a,read(s.hl),s.f&1);const v=s.a;let adjust=0;if((s.f&0x10)||(v&15)>9)adjust|=6;if((s.f&1)||v>0x99)adjust|=0x60;const out=(v-adjust)&255;s.f=logic(out)|((v^out)&0x10)|2|((s.f&1)||v>0x99?1:0);s.a=out;write(s.de,s.a);s.hl=(s.hl-1)&65535;s.de=(s.de-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
    s.a=read(s.de);[s.a,s.f]=sub(s.a,s.bc>>>8,s.f&1);write(s.de,s.a);s.de=pop();s.hl=pop();s.a=read(0xf7f4);
    if(!(s.f&1)){s.pc=0x2904;return s;}
    s.bc=(s.a<<8)|(s.bc&255);[s.de,s.hl]=[s.hl,s.de];push(0x2921);s.pc=0x2761;return s;
  }
  if(s.pc===0x2921){if(!(s.f&1)){s.pc=0x2925;return s;}[s.de,s.hl]=[s.hl,s.de];const old=read(s.hl),v=(old+1)&255;write(s.hl,v);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);s.pc=0x2925;return s;}
  throw new RangeError('Unsupported decimal divide trial entry');
}
