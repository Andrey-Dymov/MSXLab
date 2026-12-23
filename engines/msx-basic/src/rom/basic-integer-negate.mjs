// BASIC $3221–$3239: negate an integer and handle the -32768 special case.
// DAC storage $2F99 and unsigned-to-single conversion $2FCC are boundaries.
export function negateBasicInteger(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,c=0)=>{const d=a-b-c,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x322b){s.hl=read(0xf7f8)|(read(0xf7f9)<<8);push(0x3231);s.pc=0x3221;return s;}
  if(s.pc===0x3221){s.a=0;s.f=0x44;s.bc&=0xff00;[s.a,s.f]=sub(s.a,s.hl&255);s.hl=(s.hl&0xff00)|s.a;s.a=s.bc&255;[s.a,s.f]=sub(s.a,s.hl>>>8,s.f&1);s.hl=(s.a<<8)|(s.hl&255);s.pc=0x2f99;return s;}
  if(s.pc===0x3231){s.a=(s.hl>>>8)^0x80;s.f=logic(s.a);s.a|=s.hl&255;s.f=logic(s.a);if(s.a!==0){s.pc=pop();return s;}s.pc=0x3236;}
  if(s.pc===0x3236){s.a=0;s.f=0x44;s.pc=0x2fcc;return s;}
  throw new RangeError('Unsupported integer-negation entry');
}
