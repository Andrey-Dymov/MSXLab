// BASIC $3172/$3175–$3185 and $2FAF–$2FB1/$2F99–$2FA1: integer addition.
// Entry $3175 uses the caller-provided sign extension in A.
// Signed overflow yields at $2FCB for conversion to single precision.
export function addBasicIntegers(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x3172 && s.pc!==0x3175)throw new RangeError('Unsupported integer addition entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,c)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=(a,b,c)=>{const d=a+b+c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const rla=()=>{const old=s.a;s.a=((old<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);};
  if(s.pc===0x3172){s.a=s.hl>>>8;rla();[s.a,s.f]=sub(s.a,s.a,s.f&1);}s.bc=(s.a<<8)|(s.bc&255);push(s.hl);
  s.a=s.de>>>8;rla();[s.a,s.f]=sub(s.a,s.a,s.f&1);
  const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);
  [s.a,s.f]=add(s.a,s.bc>>>8,s.f&1);const before=s.a;s.a=(before>>>1)|((before&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(before&1);
  s.a^=s.hl>>>8;s.f=logical(s.a);
  if(!(s.f&0x80)){s.de=pop();write(0xf7f8,s.hl);write(0xf7f9,s.hl>>>8);s.a=2;write(0xf663,2);s.pc=pop();return s;}
  push(s.bc);[s.de,s.hl]=[s.hl,s.de];push(0x3186);s.pc=0x2fcb;return s;
}
