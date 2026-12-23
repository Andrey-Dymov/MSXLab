// BASIC $288A–$289E: triple block of packed-BCD doubling into previous bytes.
export function doubleBasicDecimalMantissa(memory, registers) {
  const s={...registers};if(s.pc!==0x288a)throw new RangeError('Expected mantissa doubling entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  s.hl=(s.de-8)&65535;s.bc=(s.bc&0xff00)|3;
  for(let block=0;block<3;block++){
    s.bc=0x0800|(s.bc&255);s.f=logic(s.a);
    do{
      const a=read(s.de),carry=s.f&1,sum=a+a+carry,v=sum&255;
      let f=(v&0xa8)|(v===0?0x40:0)|((a^a^sum)&0x10)|((~(a^a)&(a^v)&0x80)?4:0)|(sum>255?1:0);
      let adjust=0;if((f&0x10)||(v&15)>9)adjust|=6;if((f&1)||v>0x99)adjust|=0x60;
      const out=(v+adjust)&255;f=logic(out)|((v^out)&0x10)|((f&1)||v>0x99?1:0);
      s.a=out;s.f=f;write(s.hl,out);s.hl=(s.hl-1)&65535;s.de=(s.de-1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);
    }while(s.bc>>>8);
    const c=(s.bc-1)&255;s.bc=(s.bc&0xff00)|c;s.f=(s.f&1)|(c&0xa8)|(c===0?0x40:0)|(c===0x0f?0x10:0)|(c===0x7f?4:0)|2;
  }
  s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
}
