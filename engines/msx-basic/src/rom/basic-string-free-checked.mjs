// BASIC $67D0–$67D2: require a string before freeing its descriptor.
export function beginBasicCheckedStringFree(memory, registers) {
  const s={...registers};
  if(s.pc!==0x67d0||!Number.isInteger(s.sp)||s.sp<0||s.sp>65535)throw new RangeError('Unsupported checked string free entry');
  s.sp=(s.sp-1)&65535;memory.write(s.sp,0x67);s.sp=(s.sp-1)&65535;memory.write(s.sp,0xd3);s.pc=0x3058;return s;
}
