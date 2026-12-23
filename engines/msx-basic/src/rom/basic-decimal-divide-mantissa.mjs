// BASIC $28C9–$28F3: finish the exponent and set up significant digits.
export function prepareBasicDecimalDivideMantissa(memory, registers) {
  const s={...registers};if(s.pc!==0x28c9)throw new RangeError('Expected decimal divide mantissa setup');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  s.a=((s.bc>>>8)+0x41)&255;s.a&=0x7f;s.f=logic(s.a,0x10);write(s.hl,s.a);
  if(!s.a){s.pc=0x4067;return s;}
  s.a|=s.bc&255;s.f=logic(s.a);write(s.hl,0);s.hl=(s.hl-1)&65535;write(s.hl,s.a);
  s.de=0xf7fd;s.hl=0xf84e;s.bc=0x0700|(s.bc&255);s.a=0;s.f=0x44;
  do{const b=read(s.hl),d=-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((b^d)&0x10)|((b&v&0x80)?4:0)|2|(d<0?1:0);if(b)break;s.de=(s.de-1)&65535;s.hl=(s.hl-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
  word(0xf7f2,s.hl);[s.de,s.hl]=[s.hl,s.de];word(0xf7f0,s.hl);s.a=s.bc>>>8;write(0xf7f4,s.a);s.hl=0xf83e;s.pc=0x28f4;return s;
}
