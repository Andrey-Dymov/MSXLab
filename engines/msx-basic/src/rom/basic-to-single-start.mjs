import { getValueType } from './value-type.mjs';
// BASIC $2FB2–$2FBC: select integer/single/double/string conversion path.
export function beginBasicToSingle(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2fb2)throw new RangeError('Unsupported single conversion entry');
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  push(0x2fb3);Object.assign(s,getValueType(memory));if(pop()!==0x2fb3)throw new Error('GETYPR changed return address');
  if(!(s.f&4)){s.pc=pop();return s;}if(s.f&0x80){s.pc=0x2fc8;return s;}if(s.f&0x40){s.pc=0x406d;return s;}push(0x2fbd);s.pc=0x3053;return s;
}
