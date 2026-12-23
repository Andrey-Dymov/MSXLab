// BASIC $2936–$2992: choose the quotient-digit path and continue division.
export function finishBasicDecimalDivideDigit(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const compare=(a,b)=>{const d=a-b,v=d&255;return(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x2936){s.bc=pop();s.hl=pop();s.a=s.bc>>>8;let c=inc(s.bc&255);c=dec(c);s.bc=(s.bc&0xff00)|c;
    if(c){s.pc=0x2973;return s;}s.f=compare(s.a,15);if(s.a===15){s.pc=0x2964;return s;}
    const bit=s.a&1;s.f=(s.f&0xc4)|(s.a&0x28)|bit;if(!bit){s.pc=0x2973;return s;}
    push(s.bc);push(s.hl);s.hl=0xf7f6;s.bc=0x0800|(s.bc&255);s.a=0;s.f=0x44;
    do{const v=read(s.hl);s.f=compare(s.a,v);if(v){s.hl=pop();s.bc=pop();s.a=s.bc>>>8;s.pc=0x2973;return s;}s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
    s.hl=pop();s.bc=pop();let b=s.bc>>>8;const carry=b&1;b>>>=1;s.f=logic(b)|carry;b=inc(b);s.bc=(b<<8)|(s.bc&255);s.a=0;s.f=0x44;
    do{write(s.hl,0);s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);s.pc=0x2985;return s;
  }
  if(s.pc===0x2964){s.a=read(0xf7f5);s.de=(s.de&0xff00)|s.a;s.a=dec(s.a);write(0xf7f5,s.a);s.a^=s.de&255;s.f=logic(s.a);s.pc=(s.f&0x80)?0x2e7d:0x28f4;return s;}
  if(s.pc===0x2973){const old=s.a;s.a=(old>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);s.a=s.bc&255;
    if(s.f&1){for(let i=0;i<4;i++){const a=s.a,sum=a+a;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((a^a^sum)&0x10)|((~(a^a)&(a^s.a)&0x80)?4:0)|(sum>255?1:0);}write(s.hl,s.a);}
    else{s.a|=read(s.hl);s.f=logic(s.a);write(s.hl,s.a);s.hl=(s.hl+1)&65535;}
    const b=dec(s.bc>>>8);s.bc=(b<<8)|(s.bc&255);s.pc=b?0x28f6:0x2985;return s;
  }
  if(s.pc===0x2985){s.hl=0xf7fe;s.de=0xf845;s.bc=0x0800|(s.bc&255);push(0x2990);s.pc=0x2efe;return s;}
  if(s.pc===0x2990){s.pc=0x2883;return s;}
  throw new RangeError('Unsupported decimal divide digit entry');
}
