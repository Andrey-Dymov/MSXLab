// BASIC $6275–$6285: restore BASIC links and prepare the out-of-memory error.
export function stepBasicMemoryError(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  if(s.pc===0x6275){s.sp=(s.sp-1)&65535;write(s.sp,0x62);s.sp=(s.sp-1)&65535;write(s.sp,0x78);s.pc=0x4253;return s;}
  if(s.pc===0x6278){s.hl=((read(0xf674)|(read(0xf675)<<8))-2)&65535;write(0xf6b1,s.hl);write(0xf6b2,s.hl>>>8);s.de=7;s.pc=0x406f;return s;}
  throw new RangeError('Unsupported BASIC memory error entry');
}
