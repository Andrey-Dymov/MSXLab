// BASIC $273C–$2758: round a packed-BCD DAC, preserving the ROM's Z80 flags.
export function roundBasicDecimal(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),ret=()=>{s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b,c)=>{const d=a+b+c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  if(s.pc===0x273c){s.hl=0xf7fe;s.bc=0x0700|(s.bc&255);s.pc=0x2741;}
  if(s.pc!==0x2741)throw new RangeError('Unsupported decimal rounding entry');
  s.a=read(s.hl);{const d=s.a-0x50,v=d&255;s.f=(v&0x80)|(0x50&0x28)|(v===0?0x40:0)|((s.a^0x50^d)&0x10)|(((s.a^0x50)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);}if(s.f&1)return ret();
  s.hl=(s.hl-1)&65535;s.a=0;s.f=0x45;
  do{[s.a,s.f]=add(s.a,read(s.hl),s.f&1);const v=s.a;let adjust=0;if((s.f&0x10)||(v&15)>9)adjust|=6;if((s.f&1)||v>0x99)adjust|=0x60;const out=(v+adjust)&255;s.f=logic(out)|((v^out)&0x10)|((s.f&1)||v>0x99?1:0);s.a=out;write(s.hl,out);if(!(s.f&1))return ret();s.hl=(s.hl-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
  s.a=read(s.hl);const before=s.a,after=(before+1)&255;write(s.hl,after);s.f=(s.f&1)|(after&0xa8)|(after===0?0x40:0)|((before&15)===15?0x10:0)|(before===0x7f?4:0);s.a^=after;s.f=logic(s.a);if(s.f&0x80){s.pc=0x4067;return s;}s.hl=(s.hl+1)&65535;write(s.hl,0x10);return ret();
}
