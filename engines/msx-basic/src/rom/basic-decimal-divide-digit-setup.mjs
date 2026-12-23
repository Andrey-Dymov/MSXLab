// BASIC $2925–$2935: save quotient digit and select DAC nibble.
export function prepareBasicDecimalDivideDigit(memory, registers) {
  const s={...registers};if(s.pc!==0x2925)throw new RangeError('Expected divide digit setup');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  s.a=s.bc&255;s.bc=pop();s.bc=(s.bc&0xff00)|s.a;push(s.bc);
  const old=s.bc>>>8,b=((old>>>1)+1)&255,carry=old&1;
  s.bc=(b<<8)|(s.bc&255);s.f=carry|(b&0xa8)|(b===0?0x40:0)|((old>>>1&15)===15?0x10:0)|((old>>>1)===0x7f?4:0);
  s.de=b;s.hl=0xf7f5;const sum=s.hl+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|((0xf7f5^s.de^sum)&0x1000?0x10:0)|(sum>65535?1:0);
  push(0x2936);s.pc=0x279a;return s;
}
