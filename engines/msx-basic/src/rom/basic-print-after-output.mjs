// $4A8C–$4A93: test output result, release a string when requested,
// then restore the BASIC text pointer and return to the PRINT item loop.
export function continueBasicPrintAfterOutput(memory, registers) {
  const s = {...registers};
  for (const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if (!Number.isInteger(s[name]) || s[name]<0 || s[name]>max) throw new RangeError(`${name} out of range`);
  const read = p => memory.read(p & 65535);
  const push = value => { s.sp=(s.sp-1)&65535; memory.write(s.sp,value>>>8); s.sp=(s.sp-1)&65535; memory.write(s.sp,value&255); };
  if (s.pc===0x4a8c) {
    let x=s.a; x ^= x>>>4; x ^= x>>>2; x ^= x>>>1;
    s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((x&1)===0?4:0);
    s.pc=0x4a8d;
  }
  if (s.pc!==0x4a8d && s.pc!==0x4a90) throw new RangeError('Unsupported PRINT continuation entry');
  if (s.pc===0x4a8d && (s.f&0x40)) { push(0x4a90); s.pc=0x667b; return s; }
  s.hl=read(s.sp)|(read(s.sp+1)<<8); s.sp=(s.sp+2)&65535; s.pc=0x4a29;
  return s;
}
