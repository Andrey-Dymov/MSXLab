// BASIC $276B–$2796: subtract packed-BCD mantissas and normalize the sign.
export function subtractBasicDecimalMantissas(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x276b)throw new RangeError('Unsupported decimal mantissa subtraction entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const daa=()=>{const v=s.a;let adjust=0;if((s.f&0x10)||(v&15)>9)adjust|=6;if((s.f&1)||v>0x99)adjust|=0x60;const out=(v-adjust)&255;s.f=logic(out)|((v^out)&0x10)|2|((s.f&1)||v>0x99?1:0);s.a=out;};
  const ret=()=>{s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;};
  s.hl=0xf84f;s.a=read(s.hl);{const v=s.a;[,s.f]=sub(v,0x50);s.f=(s.f&~0x28)|(0x50&0x28);}if(s.a===0x50){const old=read(s.hl),v=(old+1)&255;write(s.hl,v);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);}
  s.de=0xf7fe;s.bc=0x0800|(s.bc&255);s.a=0;s.f=0x44;
  do{s.a=read(s.de);[s.a,s.f]=sub(s.a,read(s.hl),s.f&1);daa();write(s.de,s.a);s.de=(s.de-1)&65535;s.hl=(s.hl-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
  if(!(s.f&1))return ret();[s.de,s.hl]=[s.hl,s.de];s.a=read(s.hl)^0x80;s.f=logic(s.a);write(s.hl,s.a);s.hl=0xf7fe;s.bc=0x0800|(s.bc&255);s.a=0;s.f=0x44;
  do{s.a=0;[s.a,s.f]=sub(s.a,read(s.hl),s.f&1);daa();write(s.hl,s.a);s.hl=(s.hl-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);}while(s.bc>>>8);
  return ret();
}
