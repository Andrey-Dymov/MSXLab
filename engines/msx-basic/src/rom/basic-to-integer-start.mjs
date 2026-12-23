import { getValueType } from './value-type.mjs';
// $2F8A–$2F91: return integer DAC as HL, reject strings, or dispatch
// real-number conversion. The latter remains a separate routine.
export function beginBasicToInteger(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2f8a)throw new RangeError('Unsupported integer conversion entry');
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  push(0x2f8b);Object.assign(s,getValueType(memory));if(pop()!==0x2f8b)throw new Error('GETYPR changed return address');
  s.hl=read(0xf7f8)|(read(0xf7f9)<<8);
  if(s.f&0x80){s.pc=pop();return s;}
  s.pc=(s.f&0x40)?0x406d:0x2f92;return s;
}
