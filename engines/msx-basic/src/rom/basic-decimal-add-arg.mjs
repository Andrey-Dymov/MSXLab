// BASIC $2697–$2699: copy the number at HL to ARG before decimal addition.
export function beginBasicDecimalAdditionFromPointer(memory, registers) {
  const s={...registers};
  if(s.pc!==0x2697)throw new RangeError('Expected decimal addition pointer entry');
  s.sp=(s.sp-1)&0xffff;memory.write(s.sp,0x26);
  s.sp=(s.sp-1)&0xffff;memory.write(s.sp,0x9a);
  s.pc=0x2eef;
  return s;
}
