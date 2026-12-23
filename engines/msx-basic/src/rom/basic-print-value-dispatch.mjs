import { getValueType } from './value-type.mjs';
// $4A4E–$4A54: choose string output or numeric formatting for PRINT.
export function dispatchBasicPrintValue(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4a4e)throw new RangeError('Unsupported PRINT value entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  push(s.hl);push(0x4a50);Object.assign(s,getValueType(memory));if(pop()!==0x4a50)throw new Error('GETYPR changed return address');
  if(s.f&0x40){s.pc=0x4a8d;return s;}push(0x4a55);s.pc=0x3425;return s;
}
