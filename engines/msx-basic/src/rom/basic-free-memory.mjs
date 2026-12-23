import { getValueType } from './value-type.mjs';
// BASIC $69F2–$6A0D: FRE memory bounds and string garbage collection.
export function stepBasicFreeMemory(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  switch(s.pc){
    case 0x69f2:s.de=read(0xf6c6)|(read(0xf6c7)<<8);s.hl=s.sp;push(0x69fb);Object.assign(s,getValueType(memory));if(pop()!==0x69fb)throw Error('GETYPR changed return address');if(!(s.f&0x40))s.pc=0x4fc1;else call(0x67d3,0x6a01);break;
    case 0x6a01:call(0x66b6,0x6a04);break;
    case 0x6a04:s.de=read(0xf674)|(read(0xf675)<<8);s.hl=read(0xf69b)|(read(0xf69c)<<8);s.pc=0x4fc1;break;
    default:throw new RangeError('Unsupported BASIC FRE entry');
  }
  return s;
}
