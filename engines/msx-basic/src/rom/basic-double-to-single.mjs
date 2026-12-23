import { getValueType } from './value-type.mjs';
// BASIC $2FBD–$2FC7, $3053–$3057, $3752–$375E: prepare single rounding.
export function stepBasicDoubleToSingle(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x3053){s.a=4;s.pc=0x2f9e;return s;}
  if(s.pc===0x2fbd){push(0x2fc0);s.pc=0x3752;return s;}
  if(s.pc===0x3752){push(0x3753);Object.assign(s,getValueType(memory));if(pop()!==0x3753)throw new Error('GETYPR changed return address');s.hl=0xf7fd;s.bc=0x0e00|(s.bc&255);if(s.f&1){s.hl=0xf7f9;s.bc=0x0600|(s.bc&255);}s.pc=pop();return s;}
  if(s.pc===0x2fc0){s.hl=(s.hl+1)&65535;s.a=s.bc>>>8;s.f=logic(s.a);const a=s.a;s.a>>>=1;s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);s.bc=(s.a<<8)|(s.bc&255);s.pc=0x2741;return s;}
  throw new RangeError('Unsupported double to single entry');
}
