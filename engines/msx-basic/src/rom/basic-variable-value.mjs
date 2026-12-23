import { getValueType } from './value-type.mjs';
// BASIC $4E9B–$4EA8: get a variable, transfer its value to DAC and
// restore the BASIC text pointer. Variable lookup and numeric copy are boundaries.
export function stepBasicVariableValue(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4e9b){push(0x4e9e);s.pc=0x5ea4;return s;}
  if(s.pc===0x4e9e){push(s.hl);[s.de,s.hl]=[s.hl,s.de];memory.write(0xf7f8,s.hl&255);memory.write(0xf7f9,s.hl>>>8);push(0x4ea4);Object.assign(s,getValueType(memory));if(pop()!==0x4ea4)throw new Error('GETYPR changed return address');if(!(s.f&0x40)){push(0x4ea7);s.pc=0x2f08;return s;}s.pc=0x4ea7;}
  if(s.pc===0x4ea7){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported variable-value entry');
}
