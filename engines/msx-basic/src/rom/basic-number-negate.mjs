import { getValueType } from './value-type.mjs';
// $2E86–$2E96: negate a real DAC; integer negation $322B is a boundary.
export function negateBasicNumber(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2e86&&s.pc!==0x2e8d)throw new RangeError('Unsupported number negate entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x2e86){push(0x2e87);Object.assign(s,getValueType(memory));if(pop()!==0x2e87)throw new Error('GETYPR changed return address');
  if(s.f&0x80){s.pc=0x322b;return s;}if(s.f&0x40){s.pc=0x406d;return s;}}
  s.hl=0xf7f6;s.a=read(s.hl);s.f=logical(s.a);if(s.a!==0){s.a^=0x80;s.f=logical(s.a);write(s.hl,s.a);}s.pc=pop();return s;
}
