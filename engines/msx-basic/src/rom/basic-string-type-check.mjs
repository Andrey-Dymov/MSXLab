import { getValueType } from './value-type.mjs';
// BASIC $3058–$305C: accept a string DAC or raise type mismatch.
export function checkBasicStringType(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x3058)throw new RangeError('Unsupported string type check entry');
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x30);s.sp=(s.sp-1)&65535;memory.write(s.sp,0x59);
  Object.assign(s,getValueType(memory));const ret=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;if(ret!==0x3059)throw new Error('GETYPR changed return address');
  if(s.f&0x40){s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;}else s.pc=0x406d;
  return s;
}
