// BASIC $2E7D–$2E81: set DAC exponent to zero and return.
export function zeroBasicDecimal(memory, registers) {
  const s={...registers};if(s.pc!==0x2e7d)throw new RangeError('Expected DAC zero entry');
  s.a=0;s.f=0x44;memory.write(0xf7f6,0);
  s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
