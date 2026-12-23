// BASIC $280C–$282D: prepare signed exponent and move DAC mantissa to HOLD8.
// Stop before the multiplication loop at $282E, or return for underflow.
export function prepareBasicDecimalMultiplyMantissa(memory, registers) {
  const s={...registers};
  if(s.pc!==0x280c)throw new RangeError('Expected decimal multiply mantissa entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  s.a=((s.bc>>>8)+0x40)&255;s.a&=0x7f;s.f=logic(s.a,0x10);
  if(!s.a){s.pc=pop();return s;}
  s.a|=s.bc&255;s.f=logic(s.a);s.hl=(s.hl-1)&65535;write(s.hl,s.a);
  s.de=0xf845;s.bc=8;s.hl=0xf7fd;push(s.de);
  do{write(s.de,read(s.hl));s.de=(s.de-1)&65535;s.hl=(s.hl-1)&65535;s.bc=(s.bc-1)&65535;}while(s.bc);
  s.hl=(s.hl+1)&65535;s.a=0;s.f=0x44;s.bc=0x0800;
  do{write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
  s.de=pop();s.bc=0x2883;push(s.bc);s.pc=0x282e;return s;
}
