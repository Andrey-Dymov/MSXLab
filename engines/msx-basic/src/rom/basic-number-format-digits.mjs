import { getValueType } from './value-type.mjs';
import { placeBasicNumberSeparator } from './basic-number-format-separator.mjs';
// $36B3–$36DA and $370A–$370F: write DAC decimal digits and separators.
export function writeBasicFormatDigits(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x36b3)throw new RangeError('Unsupported digit formatting entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const separator=ret=>{push(ret);s.pc=0x36a0;Object.assign(s,placeBasicNumberSeparator(memory,s));if(s.pc!==ret)throw new Error('Digit separator changed return address');};
  push(s.de);push(s.hl);push(s.bc);push(0x36b9);push(0x3753);Object.assign(s,getValueType(memory));if(pop()!==0x3753)throw new Error('GETYPR changed return address');
  s.hl=0xf7fd;s.bc=0x0e00|(s.bc&255);if(s.f&1){s.hl=0xf7f9;s.bc=0x0600|(s.bc&255);}if(pop()!==0x36b9)throw new Error('Precision check changed return address');
  s.a=s.bc>>>8;s.bc=pop();s.hl=pop();s.de=0xf7f7;s.f=(s.f&0xc4)|(s.a&0x28)|1;
  for(let i=0;i<256;i++){
    push((s.a<<8)|s.f);separator(0x36c4);s.a=read(s.de);
    if(s.f&1){for(let j=0;j<4;j++){const old=s.a;s.a=(old>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);}}
    else s.de=(s.de+1)&65535;
    s.a&=15;s.f=logical(s.a)|0x10;[s.a,s.f]=add(s.a,0x30);write(s.hl,s.a);s.hl=(s.hl+1)&65535;
    const af=pop();s.a=af>>>8;s.f=af&255;s.a=dec(s.a);const carry=s.f&1;s.f=(s.f&0xc4)|(s.a&0x28)|(carry?0x10:1);
    if(s.f&0x40){separator(0x370d);write(s.hl,s.a);s.de=pop();s.pc=pop();return s;}
  }
  throw new Error('BASIC digit formatting exceeded digit count');
}
