// FIN $33D1–$3409: append a digit to the decimal DAC mantissa.
export function appendBasicRealDigit(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x33d1)throw new RangeError('Unsupported decimal digit entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const cp=(a,b)=>{const d=a-b,v=d&255;return (v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const af=pop();s.a=af>>>8;s.f=af&255;s.hl=pop();s.bc=pop();s.de=pop();
  if(s.f&0x40){s.a=read(0xf7f6);s.f=logic(s.a);s.a=0;if(s.f&0x40){s.de&=0xff;s.pc=0x32b3;return s;}}
  push(s.de);push(s.bc);push(s.hl);push((s.a<<8)|s.f);s.hl=0xf7f6;write(s.hl,1);s.a=s.de>>>8;s.f=cp(s.a,0x10);
  if(!(s.f&1)){const t=pop();s.a=t>>>8;s.f=t&255;s.hl=pop();s.bc=pop();s.de=pop();s.pc=0x32b3;return s;}
  {const old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);}
  s.f=logic(s.a);{const old=s.a;s.a=(old>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);}
  s.bc=s.a;{const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);}
  {const t=pop();s.a=t>>>8;s.f=t&255;}s.bc=(s.bc&0xff00)|s.a;s.a=s.de>>>8;
  {const old=s.a;s.a=(old>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);}
  const shift=!!(s.f&1);s.a=s.bc&255;if(shift)for(let i=0;i<4;i++)[s.a,s.f]=add(s.a,s.a);
  s.a|=read(s.hl);s.f=logic(s.a);write(s.hl,s.a);s.hl=pop();s.bc=pop();s.de=pop();s.pc=0x32b3;return s;
}
