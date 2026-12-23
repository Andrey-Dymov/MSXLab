import { getBasicNumberSign } from './basic-number-sign.mjs';

// BASIC $27E6–$280B: check zero operands, sign and exponent range;
// stop at zeroing DAC, overflow, or the mantissa setup at $280C.
export function beginBasicDecimalMultiply(memory, registers) {
  const s={...registers};
  if(s.pc!==0x27e6)throw new RangeError('Expected decimal multiply entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  push(0x27e9);s.pc=0x2e71;
  // Use the complete returned state, including flags and the consumed return.
  const sign=getBasicNumberSign(memory,s);Object.assign(s,sign);
  if(s.f&0x40){s.pc=pop();return s;}
  s.a=read(0xf847);s.f=logic(s.a);if(!s.a){s.pc=0x2e7d;return s;}
  s.bc=(s.a<<8)|(s.bc&255);s.hl=0xf7f6;s.a^=read(s.hl);s.f=logic(s.a);s.a&=0x80;s.f=logic(s.a,0x10);s.bc=(s.bc&0xff00)|s.a;
  s.bc&=0x7fff;s.a=read(s.hl)&0x7f;s.f=logic(s.a,0x10);
  const old=s.a,b=s.bc>>>8,sum=old+b;s.a=sum&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((old^b^sum)&0x10)|((~(old^b)&(old^s.a)&0x80)?4:0)|(sum>255?1:0);
  s.bc=(s.a<<8)|(s.bc&255);write(s.hl,0);s.a&=0xc0;s.f=logic(s.a,0x10);
  if(!s.a){s.pc=pop();return s;}
  const diff=s.a-0xc0,v=diff&255;s.f=(v&0x80)|(0xc0&0x28)|(v===0?0x40:0)|((s.a^0xc0^diff)&0x10)|(((s.a^0xc0)&(s.a^v)&0x80)?4:0)|2|(diff<0?1:0);
  s.pc=(s.f&0x40)?0x4067:0x280c;return s;
}
