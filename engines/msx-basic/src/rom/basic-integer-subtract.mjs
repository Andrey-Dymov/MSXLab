// BASIC ISUB $3167–$3171. Integer negation and shared addition are separate stages.
export function stepBasicIntegerSubtract(memory, registers) {
  const s={...registers};
  const sub=(a,b,c)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x3167){
    const high=s.hl>>>8;s.a=((high<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(high>>>7);
    [s.a,s.f]=sub(s.a,s.a,s.f&1);s.bc=(s.a<<8)|(s.bc&255);
    s.sp=(s.sp-1)&65535;memory.write(s.sp,0x31);s.sp=(s.sp-1)&65535;memory.write(s.sp,0x6e);s.pc=0x3221;return s;
  }
  if(s.pc===0x316e){s.a=s.bc&255;[s.a,s.f]=sub(s.a,s.bc>>>8,s.f&1);s.pc=0x3175;return s;}
  throw new RangeError('Unsupported BASIC ISUB entry');
}
