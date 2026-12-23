import { getValueType } from './value-type.mjs';
// BASIC $5439–$5467: convert BASIC numbers to a 16-bit memory address.
export function stepBasicAddressConversion(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x5439){s.bc=0x2f8a;push(s.bc);push(0x543e);Object.assign(s,getValueType(memory));if(pop()!==0x543e)throw new Error('GETYPR changed return address');if(s.f&0x80){s.pc=pop();return s;}push(0x5442);s.pc=0xff93;return s;}
  if(s.pc===0x5442){push(0x5445);s.pc=0x2e71;return s;}
  if(s.pc===0x5445){if(s.f&0x80){s.pc=pop();return s;}push(0x5449);s.pc=0x2fb2;return s;}
  if(s.pc===0x5449){s.bc=0x3245;s.de=0x8076;push(0x5452);s.pc=0x2f21;return s;}
  if(s.pc===0x5452){if(s.f&1){s.pc=pop();return s;}s.bc=0x6545;s.de=0x6053;push(0x545c);s.pc=0x2f21;return s;}
  if(s.pc===0x545c){if(!(s.f&1)){s.pc=0x4067;return s;}s.bc=0x65c5;s.de=0x6053;s.pc=0x324e;return s;}
  throw new RangeError('Unsupported address conversion entry');
}
