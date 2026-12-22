// BASIC $2EE1–$2EE7: length in D, content pointer in BC, advance HL.
export function readStringDescriptor(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['de',65535],['bc',65535]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535);
  s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;
  const c=read(s.hl);s.hl=(s.hl+1)&65535;const b=read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(b<<8)|c;
  s.pc=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
}
