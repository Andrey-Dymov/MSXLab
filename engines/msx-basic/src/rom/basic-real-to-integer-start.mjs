// BASIC $2F92–$2F98 and $305D–$3073/$30BA–$30BB: prepare real-to-integer
// conversion, handle zero/overflow and dispatch digit conversion.
export function beginBasicRealToInteger(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x2f92){push(0x2f95);s.pc=0x305d;return s;}
  if(s.pc===0x2f95){if(s.f&1){s.pc=0x4067;return s;}[s.de,s.hl]=[s.hl,s.de];s.pc=0x2f99;return s;}
  if(s.pc===0x305d){s.hl=0x30ba;push(s.hl);s.hl=0xf7f6;s.a=read(s.hl)&0x7f;s.f=logic(s.a)|0x10;s.f=cp(s.a,0x46);if(!(s.f&1)){s.pc=pop();return s;}const a=s.a,d=a-0x41,r=d&255;s.a=r;s.f=(r&0xa8)|(r===0?0x40:0)|((a^0x41^d)&0x10)|(((a^0x41)&(a^r)&0x80)?4:0)|2|(d<0?1:0);if(!(s.f&1)){s.pc=0x3074;return s;}s.f=logic(s.a);s.de=pop();s.de=0;s.pc=pop();return s;}
  if(s.pc===0x30ba){s.f=(s.f&0xc4)|1;s.pc=pop();return s;}
  throw new RangeError('Unsupported real-to-integer entry');
}
