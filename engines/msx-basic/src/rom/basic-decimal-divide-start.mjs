// BASIC $289F–$28C8: validate divisor, combine signs and exponents.
// Stop at the mantissa setup, zero result, division/overflow error or return.
export function beginBasicDecimalDivide(memory, registers) {
  const s={...registers};if(s.pc!==0x289f)throw new RangeError('Expected decimal divide entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  s.a=read(0xf847);s.f=logic(s.a);if(!s.a){s.pc=0x4058;return s;}
  s.bc=(s.a<<8)|(s.bc&255);s.hl=0xf7f6;s.a=read(s.hl);s.f=logic(s.a);if(!s.a){s.pc=0x2e7d;return s;}
  s.a^=s.bc>>>8;s.f=logic(s.a);s.a&=0x80;s.f=logic(s.a,0x10);s.bc=(s.bc&0xff00)|s.a;
  s.bc&=0x7fff;s.a=read(s.hl)&0x7f;s.f=logic(s.a,0x10);
  const b=s.bc>>>8,old=s.a,diff=old-b;s.a=diff&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((old^b^diff)&0x10)|(((old^b)&(old^s.a)&0x80)?4:0)|2|(diff<0?1:0);
  s.bc=(s.a<<8)|(s.bc&255);const carry=s.f&1,bit=s.a&1;s.a=(s.a>>>1)|(carry<<7);s.f=(s.f&0xc4)|(s.a&0x28)|bit;
  s.a^=s.bc>>>8;s.f=logic(s.a);s.a&=0x40;s.f=logic(s.a,0x10);write(s.hl,0);
  if(!s.a){s.pc=0x28c9;return s;}
  s.a=s.bc>>>8;s.a&=0x80;s.f=logic(s.a,0x10);
  if(s.a){s.pc=pop();return s;}
  s.pc=0x4067;return s;
}
