// $4AF3–$4AF9: output A+1 spaces, yielding at each BIOS OUTDO call.
export function stepBasicPrintSpaces(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const push=v=>{s.sp=(s.sp-1)&65535;memory.write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;memory.write(s.sp,v&255);};
  if(s.pc===0x4af3){const old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);s.bc=(s.a<<8)|(s.bc&255);s.pc=0x4af5;}
  if(s.pc===0x4af8){const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);if(b===0){s.pc=0x4afa;return s;}s.pc=0x4af5;}
  if(s.pc===0x4af5){s.a=0x20;push(0x4af8);s.pc=0x0018;return s;}
  throw new RangeError('Unsupported PRINT spaces entry');
}
