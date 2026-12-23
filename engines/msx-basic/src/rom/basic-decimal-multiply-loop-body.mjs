// BASIC $284A–$2882: scan ARG and drive BCD product accumulation.
export function stepBasicDecimalMultiplyLoopBody(memory, registers, {maxSteps=65536}={}) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const decC=()=>{const old=s.bc&255,c=(old-1)&255;s.bc=(s.bc&0xff00)|c;s.f=(s.f&1)|(c&0xa8)|(c===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;};
  if(s.pc===0x284a){let found=false;for(let i=0;i<maxSteps;i++){s.a=read(s.de);s.f=logic(s.a);if(s.a){found=true;break;}s.de=(s.de-1)&65535;decC();}if(!found)throw new Error('Decimal multiplier digit scan exceeded maxSteps');s.pc=0x2852;return s;}
  if(s.pc===0x2852){s.a=read(s.de);s.de=(s.de-1)&65535;push(s.de);s.hl=0xf80d;s.pc=0x2858;return s;}
  if(s.pc===0x2858){const old=s.a,sum=old+old;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((old^old^sum)&0x10)|((~(old^old)&(old^s.a)&0x80)?4:0)|(sum>255?1:0);s.pc=(s.f&1)?0x2863:(s.f&0x40)?0x2871:0x285d;return s;}
  if(s.pc===0x285d){s.de=8;const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|((old^s.de^sum)&0x1000?0x10:0)|(sum>65535?1:0);s.pc=0x2858;return s;}
  if(s.pc===0x2863){push((s.a<<8)|s.f);s.bc=0x0800|(s.bc&255);s.de=0xf7fd;push(s.hl);push(0x286d);s.pc=0x2761;return s;}
  if(s.pc===0x286d){s.hl=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x285d;return s;}
  if(s.pc===0x2871){s.bc=0x0f00|(s.bc&255);s.de=0xf804;s.hl=0xf805;push(0x287c);s.pc=0x2efe;return s;}
  if(s.pc===0x287c){write(s.hl,0);s.de=pop();decC();s.pc=(s.f&0x40)?pop():0x2852;return s;}
  if(s.pc===0x2883){s.hl=(s.hl-1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;write(s.hl,s.a);s.pc=0x26fa;return s;}
  throw new RangeError('Unsupported decimal multiply loop body entry');
}
