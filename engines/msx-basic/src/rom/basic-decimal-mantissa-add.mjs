// BASIC $2759–$276A: add packed-BCD mantissas with Z80 ADC and DAA.
export function addBasicDecimalMantissas(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc===0x2759){s.hl=0xf84e;s.de=0xf7fd;s.bc=0x0700|(s.bc&255);s.pc=0x2761;}
  if(s.pc!==0x2761)throw new RangeError('Unsupported decimal mantissa addition entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  s.a=0;s.f=0x44;
  do {
    const a=read(s.de),b=read(s.hl),carry=s.f&1,sum=a+b+carry,v=sum&255;
    let f=(v&0xa8)|(v===0?0x40:0)|((a^b^sum)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(sum>255?1:0);
    let adjust=0;if((f&0x10)||(v&15)>9)adjust|=6;if((f&1)||v>0x99)adjust|=0x60;
    const out=(v+adjust)&255;f=logic(out)|((v^out)&0x10)|((f&1)||v>0x99?1:0);
    s.a=out;s.f=f;write(s.de,out);s.de=(s.de-1)&65535;s.hl=(s.hl-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);
  }while(s.bc>>>8);
  s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
}
