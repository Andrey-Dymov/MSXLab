// BASIC $6611–$6629: prepare allocation and copying of a string.
// String allocation $668E, descriptor creation $662A and copy $67C7 are boundaries.
export function stepBasicStringCopyAllocation(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x6611){s.a=read(s.hl);s.hl=(s.hl+1)&65535;push(s.hl);push(0x6617);s.pc=0x668e;return s;}
  if(s.pc===0x6617){s.hl=pop();s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);push(0x661e);s.pc=0x662a;return s;}
  if(s.pc===0x661e){push(s.hl);s.hl=(s.hl&0xff00)|s.a;push(0x6623);s.pc=0x67c7;return s;}
  if(s.pc===0x6623){s.de=pop();s.pc=pop();return s;}
  if(s.pc===0x6625){s.a=1;s.pc=0x6627;}
  if(s.pc===0x6627){push(0x662a);s.pc=0x668e;return s;}
  throw new RangeError('Unsupported string-copy entry');
}
