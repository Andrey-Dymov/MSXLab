// FIN $33CE–$33D0: convert the accumulated integer DAC to single precision.
// The decimal digit remains on the stack; $33D1 resumes after conversion.
export function convertBasicNumberOverflow(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x33ce)throw new RangeError('Unsupported FIN overflow entry');
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x33);
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0xd1);
  s.pc=0x2fc8;return s;
}
