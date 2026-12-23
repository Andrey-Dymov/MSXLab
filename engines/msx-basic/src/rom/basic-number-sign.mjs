import { getValueType } from './value-type.mjs';
// $2EA1–$2EB0 and $2E71–$2E7C: determine the sign of a BASIC numeric DAC.
export function getBasicNumberSign(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2ea1&&s.pc!==0x2e71&&s.pc!==0x2eab&&s.pc!==0x2e79)throw new RangeError('Unsupported number-sign entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x2e79){const carry=s.f&1;s.a=carry?255:1;s.f=carry?0xbb:0;s.pc=pop();return s;}
  if(s.pc===0x2ea1){push(0x2ea2);Object.assign(s,getValueType(memory));if(pop()!==0x2ea2)throw new Error('GETYPR changed return address');
  if(s.f&0x40){s.pc=0x406d;return s;}}
  if(s.pc===0x2eab||(s.pc===0x2ea1&&(s.f&0x80))){if(s.pc===0x2ea1)s.hl=word(0xf7f8);s.a=(s.hl>>>8)|(s.hl&255);s.f=logical(s.a);if(s.a===0){s.pc=pop();return s;}s.a=s.hl>>>8;}
  else{s.a=read(0xf7f6);s.f=logical(s.a);if(s.a===0){s.pc=pop();return s;}}
  const old=s.a;s.a=((old<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);
  const carry=s.f&1;s.a=carry?255:0;s.f=carry?0xbb:0x42;
  if(!s.a){s.a=1;s.f=(s.f&1);}
  s.pc=pop();return s;
}
