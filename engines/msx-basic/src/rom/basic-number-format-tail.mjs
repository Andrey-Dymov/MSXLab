import { negateBasicNumber } from './basic-number-negate.mjs';
// $3433–$345C: apply sign, set initial digit and choose a formatter path.
export function continueBasicNumberFormat(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x3433&&s.pc!==0x3441)throw new RangeError('Unsupported number format continuation');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x3433){[s.de,s.hl]=[s.hl,s.de];if(s.f&0x80){write(s.hl,0x2d);push(s.bc);push(s.hl);push(0x343e);s.pc=0x2e86;Object.assign(s,negateBasicNumber(memory,s));if(s.pc!==0x343e)return s;s.hl=pop();s.bc=pop();s.a|=s.hl>>>8;s.f=logical(s.a);}}
  s.hl=(s.hl+1)&65535;write(s.hl,0x30);s.a=read(0xf69d);s.de=(s.a<<8)|(s.de&255);const old=s.a;s.a=((old<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);s.a=read(0xf663);
  if(s.f&1){s.pc=0x34f7;return s;}if(s.f&0x40){s.pc=0x34ef;return s;}s.f=cp(s.a,4);if(!(s.f&1)){s.pc=0x34a1;return s;}
  s.bc=0;push(0x345d);s.pc=0x36db;return s;
}
